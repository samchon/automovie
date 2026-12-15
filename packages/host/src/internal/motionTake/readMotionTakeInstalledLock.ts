import { access } from "node:fs/promises";
import path from "node:path";

import { hashFile } from "../file/hashFile";
import { readErrorCode } from "../file/readErrorCode";

/**
 * Measure the lockfile at the nearest pnpm workspace boundary, if present.
 */
export async function readMotionTakeInstalledLock(
  root: string,
): Promise<string | undefined> {
  for (let directory: string = root; ; directory = path.dirname(directory)) {
    const workspace: boolean = await access(
      path.join(directory, "pnpm-workspace.yaml"),
    )
      .then((): boolean => true)
      .catch((error: unknown): boolean => {
        if (readErrorCode(error) !== "ENOENT") throw error;
        return false;
      });
    if (workspace)
      return hashFile(path.join(directory, "pnpm-lock.yaml")).catch(
        (error: unknown): undefined => {
          if (readErrorCode(error) !== "ENOENT") throw error;
          return undefined;
        },
      );
    if (directory === path.dirname(directory)) return undefined;
  }
}
