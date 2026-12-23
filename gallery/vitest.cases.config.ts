import { createCasesConfig } from "../config/src/vitest/createCasesConfig";

// The full-scene take and check simulations run apart from the unit suite, in
// CI by shards and locally by `-t <name>` or a file path.
export default createCasesConfig(["src/**/*.cases.test.ts"]);
