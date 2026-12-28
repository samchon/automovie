import type { BigIntStats } from "node:fs";
import * as fs from "node:fs/promises";

import { readErrorCode } from "../file/readErrorCode";
import type { IPublicationTargetStat } from "./IPublicationTargetStat";

/**
 * Read the comparable `lstat` identity of one publication target, returning
 * `null` when absent and refusing symbolic links or junctions.
 */
export async function readPublicationTargetStat(
  target: string,
): Promise<IPublicationTargetStat | null> {
  try {
    const stat: BigIntStats = await fs.lstat(target, { bigint: true });
    if (stat.isSymbolicLink())
      throw new Error(
        `Publication destination ${target} is linked and cannot be replaced.`,
      );
    return {
      isDirectory: stat.isDirectory(),
      isFile: stat.isFile(),
      dev: stat.dev,
      ino: stat.ino,
      size: stat.size,
      mtimeNs: stat.mtimeNs,
      ctimeNs: stat.ctimeNs,
    };
  } catch (cause) {
    if (readErrorCode(cause) === "ENOENT") return null;
    throw cause;
  }
}
