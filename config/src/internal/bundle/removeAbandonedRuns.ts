import * as fs from "node:fs";
import * as path from "node:path";

import { RUN_FOLDER } from "./RUN_FOLDER.ts";
import { isProcessAlive } from "./isProcessAlive.ts";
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
  const alive = new Map<number, boolean>();
  for (const entry of await fs.promises.readdir(cacheDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pid = Number(RUN_FOLDER.exec(entry.name)?.[1]);
    if (!Number.isSafeInteger(pid)) continue;
    if (!alive.has(pid)) alive.set(pid, isProcessAlive(pid));
    if (!alive.get(pid)) removeRunFolder(path.join(cacheDir, entry.name));
  }
}
