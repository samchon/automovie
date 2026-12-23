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
  for (const name of await fs.promises.readdir(cacheDir)) {
    const pid: string | undefined = RUN_FOLDER.exec(name)?.[1];
    if (pid !== undefined && !isProcessAlive(Number(pid)))
      await removeRunFolder(path.join(cacheDir, name));
  }
}
