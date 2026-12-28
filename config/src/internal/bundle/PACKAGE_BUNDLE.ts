import * as fs from "node:fs";
import * as path from "node:path";

import type { ExportTarget } from "../surface/ExportTarget";
import { exportTargets } from "../surface/exportTargets.ts";

/**
 * The Rolldown configuration of the package whose folder the build starts in,
 * which `rolldown.config.ts` hands to Rolldown.
 *
 * Rolldown bundles each ES module that the published `exports` name from the
 * source file at the same path under `src/`, as three.js builds its published
 * entries in one run. A file per source module handed a production's Vite
 * build and Node's `require(esm)` every module the entries reach as a file of
 * its own, and an empty file for each type-only module. Entries of one package
 * share chunks, so a class keeps one identity across its subpaths.
 *
 * Rolldown strips the TypeScript itself. The package's `ttsc` step has already
 * type-checked and linted the same files, and no package uses a ttsc transform
 * plugin, so a second `ttsc` pass here would re-prove the project unchanged.
 */
export const PACKAGE_BUNDLE: IPackageBundle = {
  input: Object.fromEntries(
    [...new Set(exportTargets(readManifest().publishConfig.exports))]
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

function readManifest(): IPublishedManifest {
  return JSON.parse(fs.readFileSync("package.json", "utf8"));
}

/** The Rolldown options that a package build sets. */
interface IPackageBundle {
  readonly input: Readonly<Record<string, string>>;
  readonly external: (id: string) => boolean;
  readonly output: IPackageBundleOutput;
}

interface IPackageBundleOutput {
  readonly dir: string;
  readonly format: "esm";
  readonly sourcemap: boolean;
  readonly entryFileNames: string;
  readonly chunkFileNames: string;
}

/** The part of a `package.json` that names what the package publishes. */
interface IPublishedManifest {
  readonly publishConfig: IPublishedExports;
}

interface IPublishedExports {
  readonly exports: ExportTarget;
}
