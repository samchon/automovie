import * as fs from "node:fs";
import * as path from "node:path";

import { removeRunFolder } from "./removeRunFolder.ts";

/**
 * Remove the bundles of runs whose process died before closing.
 *
 * A run names its folder `bundle-<process>-<random>`.
 *
 * @param cacheDir The folder that holds the runs' folders.
 */
export async function removeAbandonedRuns(cacheDir: string): Promise<void> {
  if (!fs.existsSync(cacheDir)) return;
  for (const name of await fs.promises.readdir(cacheDir)) {
    const pid: string | undefined = RUN.exec(name)?.[1];
    if (pid !== undefined && !alive(Number(pid)))
      await removeRunFolder(path.join(cacheDir, name));
  }
}

/** The folder of one run's bundle, named by its process. */
const RUN: RegExp = /^bundle-(\d+)-/u;

/** Whether a process of this machine is still running. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}
