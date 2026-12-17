import * as fs from "node:fs";
import * as path from "node:path";
import type { Vite, Vitest } from "vitest/node";

import type { IBundledTests } from "./IBundledTests";
import { bundleTests } from "./bundleTests";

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

  const bundle = async (files: readonly string[]): Promise<void> => {
    if (vitest === undefined) return;
    const added: string[] = [...new Set(files.map((file: string) => path.resolve(file)))].filter(
      (file: string): boolean =>
        !entries.has(file) &&
        fs.existsSync(file) &&
        !MOCKING.test(fs.readFileSync(file, "utf8")),
    );
    if (added.length === 0) return;
    fs.mkdirSync(cacheDir, { recursive: true });
    const outdir: string = fs.mkdtempSync(
      path.join(cacheDir, `bundle-${process.pid}-`),
    );
    vitest.onClose((): Promise<void> => remove(outdir));
    // Record the build before waiting, so a file loaded meanwhile shares it.
    const built: Promise<Map<string, string>> = removeAbandoned(cacheDir).then(
      () => bundleTests(root, added, outdir),
    );
    for (const file of added)
      entries.set(file, built.then((all: Map<string, string>): string => all.get(file)!));
    await built;
  };

  return {
    name: "automovie:bundled-tests",
    enforce: "pre",
    api: { bundle },
    configureVitest(context): void {
      if (context.vitest.config.watch) return;
      vitest = context.vitest;
      root = path.resolve(context.project.config.root);
      cacheDir = path.resolve(context.project.vite.config.cacheDir);
    },
    async load(id: string): Promise<string | undefined> {
      if (!/\.test\.tsx?$/u.test(id)) return undefined;
      // `vitest list` loads test files without the global setup.
      await bundle([id]);
      const entry: string | undefined = await entries.get(path.resolve(id));
      return entry && `import ${JSON.stringify(entry.split(path.sep).join("/"))};`;
    },
  };
}

/** A test file that replaces modules, which only Vitest's own loader can do. */
const MOCKING: RegExp = /\bvi\s*\.\s*(?:mock|doMock|importActual|importMock|resetModules)\b/u;

/** The folder of one run's bundle, named by its process. */
const RUN: RegExp = /^bundle-(\d+)-/u;

/** Remove the bundles of runs whose process died before closing. */
async function removeAbandoned(cacheDir: string): Promise<void> {
  if (!fs.existsSync(cacheDir)) return;
  for (const name of await fs.promises.readdir(cacheDir)) {
    const pid: string | undefined = RUN.exec(name)?.[1];
    if (pid !== undefined && !alive(Number(pid)))
      await remove(path.join(cacheDir, name));
  }
}

/** Remove a run's folder, which a scanner may still hold open for a moment. */
function remove(folder: string): Promise<void> {
  return fs.promises.rm(folder, {
    recursive: true,
    force: true,
    maxRetries: 3,
  });
}

/** Whether a process of this machine is still running. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}
