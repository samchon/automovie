import * as path from "node:path";

import { nodeTarget } from "../../bundle/nodeTarget.ts";
import type { Esbuild } from "./Esbuild";
import type { EsbuildMessage } from "./EsbuildMessage";
import type { EsbuildOptions } from "./EsbuildOptions";
import type { EsbuildPlugin } from "./EsbuildPlugin";
import type { ILocationMarker } from "./ILocationMarker";
import { defineLocations } from "./defineLocations.ts";
import { installedPackages } from "./installedPackages.ts";
import { loadEsbuild } from "./loadEsbuild.ts";
import { locatedSources } from "./locatedSources.ts";
import { recordBrokenSources } from "./recordBrokenSources.ts";
import { removeRunFolder } from "./removeRunFolder.ts";
import { rewrittenSources } from "./rewrittenSources.ts";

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
 * @returns Each test file's bundled module.
 */
export async function bundleTests(
  root: string,
  files: readonly string[],
  outdir: string,
): Promise<Map<string, string>> {
  const { build }: Esbuild = loadEsbuild(root);
  const broken: Map<string, string[]> = new Map();
  const located: Set<string> = new Set();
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
  while (true) {
    const plugins: EsbuildPlugin[] = [
      rewrittenSources(broken, located),
      installedPackages(root),
    ];
    try {
      await build({ ...options, plugins });
    } catch (error) {
      if (
        !recordBrokenSources((error as { errors?: EsbuildMessage[] }).errors ?? [], root, broken)
      )
        throw error;
      continue;
    }
    // Few sources read their own location, so only a bundle that holds one is
    // built again with that source rewritten.
    const before: number = located.size;
    for (const source of locatedSources(outdir)) located.add(source);
    if (located.size === before) break;
    removeRunFolder(outdir);
  }
  return new Map(
    files.map((file: string, index: number): [string, string] => [
      file,
      path.join(outdir, `${index}.mjs`),
    ]),
  );
}
