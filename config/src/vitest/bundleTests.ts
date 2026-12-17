import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

import type { Esbuild } from "./Esbuild";
import { LOCATION_MARKERS } from "./LOCATION_MARKERS";
import { installedPackages } from "./installedPackages";
import { locatedSources } from "./locatedSources";
import { rewrittenSources } from "./rewrittenSources";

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
  const { build } = loadEsbuild(root);
  const broken: Map<string, string[]> = new Map();
  const located: Set<string> = new Set();
  const options: BuildOptions = {
    absWorkingDir: root,
    entryPoints: files.map((file: string, index: number) => ({ in: file, out: String(index) })),
    outdir,
    outExtension: { ".js": ".mjs" },
    chunkNames: "chunk-[hash]",
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "node",
    target: "esnext",
    // Node resolves with no "module" condition, which esbuild adds by default.
    conditions: [],
    external: ["vitest"],
    define: LOCATION_MARKERS,
    jsx: "automatic",
    // Vitest maps a failure's stack to its source through the bundle's map.
    sourcemap: "linked",
    sourcesContent: false,
    logLevel: "silent",
  };
  while (true) {
    const plugins = [
      rewrittenSources(broken, located),
      installedPackages(root),
    ];
    try {
      await build({ ...options, plugins });
    } catch (error) {
      if (!report((error as { errors?: Message[] }).errors ?? [], root, broken))
        throw error;
      continue;
    }
    // Few sources read their own location, so only a bundle that holds one is
    // built again with that source rewritten.
    const before: number = located.size;
    for (const source of locatedSources(outdir)) located.add(source);
    if (located.size === before) break;
    fs.rmSync(outdir, { recursive: true, force: true, maxRetries: 3 });
  }
  return new Map(
    files.map((file: string, index: number): [string, string] => [
      file,
      path.join(outdir, `${index}.mjs`),
    ]),
  );
}
type BuildOptions = NonNullable<Parameters<Esbuild["build"]>[0]>;

type Message = Awaited<ReturnType<Esbuild["build"]>>["errors"][number];

/**
 * Record the sources a failed build names.
 *
 * @returns Whether the build named a source it had not named before.
 */
function report(
  errors: readonly Message[],
  root: string,
  broken: Map<string, string[]>,
): boolean {
  const found: Map<string, string[]> = new Map();
  for (const { location, text } of errors) {
    if (location === null) continue;
    const file: string = path.resolve(root, location.file);
    if (broken.has(file)) continue;
    const at: string = `${file}:${location.line}:${location.column + 1}: ${text}\n    ${location.lineText.trim()}`;
    found.set(file, [...(found.get(file) ?? []), at]);
  }
  for (const [file, messages] of found) broken.set(file, messages);
  return found.size !== 0;
}

/** Load the esbuild that the tested package's Vitest transforms with. */
function loadEsbuild(root: string): Esbuild {
  const from = (file: string): NodeJS.Require => createRequire(
    fs.realpathSync(file),
  );
  const tested: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const vitest: NodeJS.Require = from(tested.resolve("vitest/package.json"));
  return from(vitest.resolve("vite/package.json"))("esbuild");
}
