import { hasProductionHost } from "./internal/command/hasProductionHost";

export * from "./command";
export * from "./scaffold";

// The CommonJS package exposes the former Node API only in a production.
// Resolve the optional peer separately so an error inside it is never swallowed.
if (typeof module !== "undefined" && hasProductionHost(require.resolve))
  module.exports = require("./compatibility");
