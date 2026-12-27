import * as path from "node:path";

import { nodeTarget } from "../../bundle/nodeTarget.ts";
import type { Esbuild } from "./Esbuild";
import type { EsbuildMessage } from "./EsbuildMessage";
import type { EsbuildOptions } from "./EsbuildOptions";
import type { ILocationMarker } from "./ILocationMarker";
import { brokenSources } from "./brokenSources.ts";
import { defineLocations } from "./defineLocations.ts";
import { installedPackages } from "./installedPackages.ts";
import { loadEsbuild } from "./loadEsbuild.ts";
import { recordBrokenSources } from "./recordBrokenSources.ts";
import { writeLocations } from "./writeLocations.ts";

/**
 * Bundle the selected test files and the workspace sources they reach.
 *
 * Vite serves Vitest one module per round trip, so a suite that reaches a
 * package entry spends minutes on thousands of small sources. One esbuild pass
 * reads the same graph in seconds. Each test file stays a module of its own,
 * and the sources several test files reach are emitted once as shared chunks,
 * so they keep one instance in the run as they do under Vite.
 *
 * A source that does not compile becomes a module that throws its errors. The
 * test files that reach it fail with them and the others still run.
 *
 * @param root The tested package's folder.
 * @param files The test files' absolute paths.
 * @param outdir The run's own output folder.
 * @param tell Receives a line for each pass with its time and what asks for another one.
 * @returns Each test file's bundled module.
 */
export async function bundleTests(
  root: string,
  files: readonly string[],
  outdir: string,
  tell: (line: string) => void = (): void => {},
): Promise<Map<string, string>> {
  const { build }: Esbuild = loadEsbuild(root);
  const broken: Map<string, string[]> = new Map();
  const options: EsbuildOptions = {
    absWorkingDir: root,
    entryPoints: files.map((
      file: string,
      index: number,
    ): { in: string; out: string } => ({ in: file, out: String(index) })),
    outdir,
    outExtension: { ".js": ".mjs" },
    chunkNames: "chunk-[hash]",
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "node",
    target: nodeTarget(root),
    // Node resolves with no "module" condition, which esbuild adds by default.
    conditions: [],
    external: ["vitest"],
    define: defineLocations(({ marker }: ILocationMarker): string => marker),
    jsx: "automatic",
    // Vitest maps a failure's stack to its source through the bundle's map.
    sourcemap: "linked",
    sourcesContent: false,
    logLevel: "silent",
  };
  for (let isBuilt: boolean = false; !isBuilt; ) {
    const begun: number = performance.now();
    const passed = (): string => `Bundled ${files.length} entries in ${((performance.now() - begun) / 1000).toFixed(1)} s`;
    try {
      await build({
        ...options,
        plugins: [brokenSources(broken), installedPackages(root)],
      });
      isBuilt = true;
      tell(passed());
    } catch (error) {
      if (
        !recordBrokenSources((error as { errors?: EsbuildMessage[] }).errors ?? [], root, broken)
      )
        throw error;
      tell(
        `${passed()}, and once more because ${broken.size} sources do not compile`,
      );
    }
  }
  writeLocations(outdir);
  return new Map(
    files.map((file: string, index: number): [string, string] => [
      file,
      path.join(outdir, `${index}.mjs`),
    ]),
  );
}
