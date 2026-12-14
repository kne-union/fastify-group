const fp = require('fastify-plugin');
const path = require('node:path');

module.exports = fp(async (fastify, options) => {
  options = Object.assign(
    {},
    {
      dbTableNamePrefix: 't_',
      name: 'group',
      tenant: null, // 传入 fastify.tenant 即开启租户隔离
      // 是否向 Fastify 注册 HTTP 路由（false 时仅挂 models/services，不进 OpenAPI / MCP）
      registerHttp: true,
      // 为 true 时给本包全部 HTTP schema 打上 'x-mcp-deny': true（默认不 deny）
      mcpDeny: false,
      getAuthenticate: () => {
        return [];
      }
    },
    options
  );

  if (options.tenant && !options.tenant.authenticate?.tenantUser) {
    throw new Error('options.tenant 需为 @kne/fastify-tenant 命名空间（需包含 authenticate.tenantUser）');
  }

  const modules = [];
  if (options.registerHttp !== false) {
    modules.push(['controllers', path.resolve(__dirname, './libs/controllers')]);
  }
  modules.push(
    [
      'models',
      await fastify.sequelize.addModels(path.resolve(__dirname, './libs/models'), {
        prefix: options.dbTableNamePrefix,
        modelPrefix: options.name
      })
    ],
    ['services', path.resolve(__dirname, './libs/services')]
  );

  fastify.register(require('@kne/fastify-namespace'), {
    options,
    name: options.name,
    modules
  });
});
