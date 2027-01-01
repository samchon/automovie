import * as fs from "node:fs";
import * as path from "node:path";

import type { ExportTarget } from "../internal/surface/ExportTarget";
import type { ISdkManifest } from "../internal/surface/ISdkManifest";
import { exportTargets } from "../internal/surface/exportTargets.ts";

/**
 * Bundle the current package's published ES modules in one Rolldown build.
 *
 * Shared chunks preserve class identity across subpaths. The package's ttsc
 * step checks the sources and emits declarations before Rolldown strips types.
 */
export function createRolldownConfig(): IRolldownConfig {
  const manifest: ISdkManifest = JSON.parse(
    fs.readFileSync("package.json", "utf8"),
  );
  const targets: Set<string> = new Set(
    exportTargets(manifest.publishConfig.exports as ExportTarget),
  );
  const input: Record<string, string> = Object.fromEntries(
    [...targets]
      .filter((file: string): boolean => file.endsWith(".mjs"))
      .map((file: string): [string, string] => {
        const name: string = path.posix.relative("lib", file).slice(0, -".mjs".length);
        return [name, `./src/${name}.ts`];
      }),
  );
  return {
    input,
    external: (id: string): boolean => !id.startsWith(".") && !path.isAbsolute(id),
    output: {
      dir: "./lib",
      format: "esm",
      sourcemap: true,
      entryFileNames: "[name].mjs",
      chunkFileNames: "[name]-[hash].mjs",
    },
  };
}

interface IRolldownConfig {
  readonly input: Readonly<Record<string, string>>;
  readonly external: (id: string) => boolean;
  readonly output: IRolldownOutput;
}

interface IRolldownOutput {
  readonly dir: string;
  readonly format: "esm";
  readonly sourcemap: boolean;
  readonly entryFileNames: string;
  readonly chunkFileNames: string;
}
