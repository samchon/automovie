import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { isProcessAlive } from "../file/isProcessAlive";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { ILinkedDrawProgram } from "./ILinkedDrawProgram";
import { hasBundleInputs } from "./hasBundleInputs";
import { recordBundleInputs } from "./recordBundleInputs";

/**
 * Write the page program of a production that links packages to their sources,
 * or take the one that an earlier run bundled from the same sources.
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
 * is. A program therefore keeps the state of the files it was bundled from, and
 * the next run takes it only while they stand as they were. Vite never writes
 * into a bundle that it takes again, so any number of runs may share one. A
 * program without a present bundle is removed once no process uses it.
 *
 * @param root The production's folder.
 * @param module The subject module, relative to `root`.
 * @param script Writes the program from the subject module's specifier.
 */
export function writeLinkedDrawProgram(
  root: string,
  module: string,
  script: (specifier: string) => string,
): ILinkedDrawProgram {
  const started: number = Date.now();
  const packages: string = path.join(
    readProductionLayout(root).cache("draw"),
    "node_modules",
  );
  const run: string = `${process.pid}-${randomUUID()}`;
  // Every program stands equally deep, so one text serves each of them.
  const text: string = script(
    path
      .relative(path.join(packages, run), path.resolve(root, module))
      .split(path.sep)
      .join("/"),
  );
  fs.mkdirSync(packages, { recursive: true });
  let taken: string | undefined;
  for (const name of fs.readdirSync(packages)) {
    if (!name.startsWith(NAME)) continue;
    const folder: string = path.join(packages, name);
    const lock = path.join(packages, `.claim-${name}`);
    try {
      fs.mkdirSync(lock);
    } catch (error) {
      if (readErrorCode(error) === "EEXIST") continue;
      throw error;
    }
    try {
      if (!fs.existsSync(folder) || !fs.lstatSync(folder).isDirectory()) continue;
      const programText: string | undefined = readProgramText(folder);
      if (programText === text) {
        if (taken === undefined && hasBundleInputs(folder)) {
          fs.writeFileSync(path.join(folder, `${USER}${run}`), "");
          taken = name;
        } else if (!isUsed(folder)) removeFolder(folder);
      } else if (
        !isUsed(folder) &&
        (programText === undefined || !hasBundleInputs(folder))
      ) {
        removeFolder(folder);
      }
    } finally {
      fs.rmdirSync(lock);
    }
  }

  const name: string = taken ?? `${NAME}${run}`;
  const folder: string = path.join(packages, name);
  if (taken === undefined) {
    fs.mkdirSync(folder);
    fs.writeFileSync(
      path.join(folder, "package.json"),
      JSON.stringify({ name, main: PROGRAM }),
    );
    fs.writeFileSync(path.join(folder, PROGRAM), text);
  }
  let kept: boolean = false;
  return {
    name,
    cacheDir: path.join(folder, ".vite"),
    keep: (files: readonly string[]): void => {
      // The program itself is compared by its text.
      const own: string = fs.realpathSync.native(folder) + path.sep;
      const outputs = listFiles(path.join(folder, ".vite"));
      if (outputs === null) {
        kept = false;
        return;
      }
      kept = recordBundleInputs(
        folder,
        files.filter((file: string): boolean => !file.startsWith(own)),
        started,
        outputs,
      );
    },
    remove: (): void => {
      if (taken !== undefined)
        fs.rmSync(path.join(folder, `${USER}${run}`), { force: true });
      else if (!kept) removeFolder(folder);
    },
  };
}

/** The package that a run writes, followed by its process and a random name. */
const NAME: string = "draw-program-";

/** The mark of a run in a package that another run wrote, followed by the same. */
const USER: string = "run-";

/** The module of the package. */
const PROGRAM: string = "index.js";

/** List every file below a folder, in a stable order. */
function listFiles(folder: string): string[] | null {
  const found: string[] = [];
  function walk(current: string): void {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries.sort((a: fs.Dirent, b: fs.Dirent): number =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    )) {
      const file: string = path.join(current, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile()) found.push(file);
      else throw new Error(`Unexpected linked draw output at ${file}`);
    }
  }
  try {
    if (fs.existsSync(folder)) walk(folder);
    return found;
  } catch {
    // Never retain a partial inventory after a failed directory walk.
    return null;
  }
}

/** Read the program text of a kept folder, or `undefined` when absent. */
function readProgramText(folder: string): string | undefined {
  try {
    return fs.readFileSync(path.join(folder, PROGRAM), "utf8");
  } catch {
    return undefined;
  }
}

/** Whether the process that wrote a program, or one that took it, still runs. */
function isUsed(folder: string): boolean {
  return [path.basename(folder), ...fs.readdirSync(folder)].some(
    (name: string): boolean => {
      const prefix: string | undefined = [NAME, USER].find((prefix) =>
        name.startsWith(prefix),
      );
      return (
        prefix !== undefined &&
        isProcessAlive(Number.parseInt(name.slice(prefix.length), 10))
      );
    },
  );
}

/**
 * Remove a folder that a virus scanner or the ended bundler may still hold open
 * on Windows.
 *
 * Node waits 100 ms longer before each try, 0.6 s in all. The three tries are
 * a choice: this call blocks the process.
 */
function removeFolder(folder: string): void {
  fs.rmSync(folder, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 100,
  });
}
