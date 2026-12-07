import ttsc from "@ttsc/unplugin/rolldown";
import * as path from "node:path";
import { globSync } from "tinyglobby";

// The package runs this config from its own directory. Preserve the source
// layout so each CommonJS file emitted by ttsc has a matching native ESM file.
export default {
  input: globSync("./src/**/*.{ts,tsx}", {
    ignore: ["src/**/*.test.{ts,tsx}", "src/internal/test/**"],
  }),
  external: (id: string): boolean => !id.startsWith(".") && !path.isAbsolute(id),
  output: {
    dir: "./lib",
    format: "esm",
    sourcemap: true,
    entryFileNames: "[name].mjs",
    preserveModules: true,
    preserveModulesRoot: "src",
  },
  plugins: [ttsc()],
};
