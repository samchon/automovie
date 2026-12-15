export * from "./command";
export * from "./scaffold";

// The CommonJS package exposes the former Node API only in a production.
// Resolve the optional peer separately so an error inside it is never swallowed.
if (typeof module !== "undefined" && hasHost())
  module.exports = require("./compatibility");

function hasHost(): boolean {
  try {
    require.resolve("@automovie/host");
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "MODULE_NOT_FOUND") return false;
    throw error;
  }
}
