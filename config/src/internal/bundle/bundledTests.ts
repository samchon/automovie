import * as fs from "node:fs";
import * as path from "node:path";
import type { Vite, Vitest, VitestPluginContext } from "vitest/node";

import { classifySource } from "../workspace/classifySource.ts";
import type { Esbuild } from "./Esbuild";
import type { IBundledTests } from "./IBundledTests";
import { bundleTests } from "./bundleTests.ts";
import { isLoaderBound } from "./isLoaderBound.ts";
import { loadEsbuild } from "./loadEsbuild.ts";
import { removeAbandonedRuns } from "./removeAbandonedRuns.ts";
import { removeRunFolder } from "./removeRunFolder.ts";

/**
 * Serve each selected test file from one bundle built for the run.
 *
 * The bundle is built from the current sources on every run and lies in a
 * folder of its own, so runs of one package share nothing and wait for nothing.
 * Vitest keeps its runner, filters, reporters and assertions and only imports
 * the bundled file instead of its source.
 *
 * Watch mode follows sources through Vite's module graph, which a bundle
 * bypasses, so there Vite serves the test files itself.
 */
export function bundledTests(): Vite.Plugin<IBundledTests> {
  let vitest: Vitest | undefined;
  let root: string = "";
  let cacheDir: string = "";
  const entries: Map<string, Promise<string>> = new Map();

  async function bundle(files: readonly string[]): Promise<void> {
    if (vitest === undefined) return;
    const esbuild: Esbuild = loadEsbuild(root);
    const added: string[] = [];
    for (
      const file of
      new Set(files.map((name: string): string => path.resolve(name)))
    ) {
      if (entries.has(file) || !fs.existsSync(file)) continue;
      if (!(await isLoaderBound(esbuild, file))) added.push(file);
    }
    if (added.length === 0) return;
    fs.mkdirSync(cacheDir, { recursive: true });
    const outdir: string = fs.mkdtempSync(
      path.join(cacheDir, `bundle-${process.pid}-`),
    );
    vitest.onClose((): void => removeRunFolder(outdir));
    // Record the build before waiting, so a file loaded meanwhile shares it.
    const built: Promise<Map<string, string>> = removeAbandonedRuns(cacheDir).then(
      (): Promise<Map<string, string>> =>
        bundleTests(root, added, outdir, (line: string): void =>
          console.log(line),
        ),
    );
    for (const file of added)
      entries.set(file, built.then((all: Map<string, string>): string => all.get(file)!));
    await built;
  }

  return {
    name: "automovie:bundled-tests",
    enforce: "pre",
    api: { bundle },
    configureVitest(context: VitestPluginContext): void {
      if (context.vitest.config.watch) return;
      vitest = context.vitest;
      root = path.resolve(context.project.config.root);
      cacheDir = path.resolve(context.project.vite.config.cacheDir);
    },
    async load(id: string): Promise<string | undefined> {
      if (classifySource(id) !== "test") return undefined;
      // `vitest list` loads test files without the global setup.
      await bundle([id]);
      const entry: string | undefined = await entries.get(path.resolve(id));
      return entry && `import ${JSON.stringify(entry.split(path.sep).join("/"))};`;
    },
  };
}
