import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { isProcessAlive } from "../file/isProcessAlive";
import type { ILinkedDrawProgram } from "./ILinkedDrawProgram";

/**
 * Write the page program of a production that links the SDK to its sources.
 *
 * Vite pre-bundles installed packages but serves a linked one file by file,
 * which for the whole SDK is thousands of requests a page (Vite, "Dependency
 * Pre-Bundling", "Monorepos and Linked Dependencies"). The program is written
 * as a package beside the page, so `optimizeDeps.include` bundles it with the
 * subject module and every source they reach in one esbuild pass. Bundling the
 * SDK's packages alone would give a source that the production also imports by
 * its path a second instance.
 *
 * Vite keys its lasting cache by the lockfile, which a source edit leaves as it
 * is, so the bundle belongs to one run. A run removes the programs of runs whose
 * process has ended without doing so.
 *
 * @param root The production's folder.
 * @param module The subject module, relative to `root`.
 * @param script Writes the program from the subject module's specifier.
 * @returns The program, or `undefined` when the SDK is installed.
 */
export function writeLinkedDrawProgram(
  root: string,
  module: string,
  script: (specifier: string) => string,
): ILinkedDrawProgram | undefined {
  if (!isRenderLinked(root)) return undefined;
  const packages: string = path.join(
    root, "node_modules", ".cache", "automovie", "draw", "node_modules",
  );
  fs.mkdirSync(packages, { recursive: true });
  for (const name of fs.readdirSync(packages)) {
    const pid: string | undefined = /^draw-program-(\d+)-/u.exec(name)?.[1];
    if (pid !== undefined && !isProcessAlive(Number(pid)))
      removeFolder(path.join(packages, name));
  }
  const name: string = `draw-program-${process.pid}-${randomUUID()}`;
  const folder: string = path.join(packages, name);
  fs.mkdirSync(folder);
  fs.writeFileSync(
    path.join(folder, "package.json"),
    JSON.stringify({ name, main: "index.js" }),
  );
  fs.writeFileSync(
    path.join(folder, "index.js"),
    script(
      path
        .relative(folder, path.resolve(root, module))
        .split(path.sep)
        .join("/"),
    ),
  );
  return {
    name,
    cacheDir: path.join(folder, ".vite"),
    remove: (): void => removeFolder(folder),
  };
}

/** Whether the page's `@automovie/render` is a source outside `node_modules`. */
function isRenderLinked(root: string): boolean {
  let folder: string = path.resolve(root);
  while (!fs.existsSync(path.join(folder, RENDER))) {
    const parent: string = path.dirname(folder);
    if (parent === folder) return false;
    folder = parent;
  }
  return !fs
    .realpathSync(path.join(folder, RENDER))
    .split(path.sep)
    .includes("node_modules");
}

/** Remove a folder that a scanner may still hold open for a moment. */
function removeFolder(folder: string): void {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}

/** Where a folder keeps the package that draws the page. */
const RENDER: string = path.join("node_modules", "@automovie", "render");
