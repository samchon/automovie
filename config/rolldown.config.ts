import * as path from "node:path";
import { globSync } from "tinyglobby";

// The package runs this config from its own directory. Preserve the source
// layout so each CommonJS file emitted by ttsc has a matching native ESM file.
// Rolldown strips the TypeScript itself. The package's `ttsc` step has already
// type-checked and linted the same files, and no package uses a ttsc transform
// plugin, so a ttsc pass here would return every file unchanged; it re-proved
// the whole project for each file, which cost the engine 19 minutes in CI.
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
};
