import * as fs from "node:fs";
import * as path from "node:path";

import type { ExportTarget } from "./src/internal/surface/ExportTarget";
import { exportTargets } from "./src/internal/surface/exportTargets.ts";

// The package runs this config from its own directory. Rolldown bundles each
// ES module its published `exports` name from the source file at the same path
// under `src/`, as three.js builds its published entries in one run. A file per
// source module handed a production's Vite build and Node's `require(esm)`
// every module the entries reach as a file of its own, and an empty file for
// each type-only module. Entries of one package share chunks, so a class keeps
// one identity across its subpaths.
// Rolldown strips the TypeScript itself. The package's `ttsc` step has already
// type-checked and linted the same files, and no package uses a ttsc transform
// plugin, so a ttsc pass here would return every file unchanged; it re-proved
// the whole project for each file, which cost the engine 19 minutes in CI.
const manifest: { publishConfig: { exports: ExportTarget } } = JSON.parse(
  fs.readFileSync("package.json", "utf8"),
);

export default {
  input: Object.fromEntries(
    [...new Set(exportTargets(manifest.publishConfig.exports))]
      .filter((file: string): boolean => file.endsWith(".mjs"))
      .map((file: string): [string, string] => {
        const name: string = path.posix
          .relative("lib", file)
          .slice(0, -".mjs".length);
        return [name, `./src/${name}.ts`];
      }),
  ),
  external: (id: string): boolean => !id.startsWith(".") && !path.isAbsolute(id),
  output: {
    dir: "./lib",
    format: "esm",
    sourcemap: true,
    entryFileNames: "[name].mjs",
    chunkFileNames: "[name]-[hash].mjs",
  },
};
