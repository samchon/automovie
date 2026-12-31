import type { BigIntStats } from "node:fs";
import { stat } from "node:fs/promises";

import type { InstalledFileHash } from "./InstalledFileHash";
import { hashFile } from "./hashFile";
import { readErrorCode } from "./readErrorCode";

/**
 * Hash the many files of packages and productions, and read none twice while it
 * stays the same.
 *
 * Whoever reads the same files again, such as a server or a render that looks at
 * them before and after, holds one of these for as long as it lives. A digest
 * answers again while the file's size and times stay equal. A file changed less than
 * two seconds before it was read is hashed again, because a file system may record
 * two changes in that span with one time (FAT keeps two seconds).
 */
export function createInstalledFileHash(): InstalledFileHash {
  const digests: Map<string, readonly [key: string, digest: string]> = new Map();
  return async (file: string): Promise<string | null> => {
    let state: BigIntStats;
    try {
      state = await stat(file, { bigint: true });
    } catch (error) {
      if (readErrorCode(error) === "ENOENT") return null;
      throw error;
    }
    if (!state.isFile()) return null;
    const key: string = `${state.dev}:${state.ino}:${state.size}:${state.mtimeNs}:${state.ctimeNs}`;
    const kept: readonly [key: string, digest: string] | undefined =
      digests.get(file);
    if (kept?.[0] === key) return kept[1];
    const settled: boolean =
      BigInt(Date.now()) - state.mtimeMs > 2000n &&
      BigInt(Date.now()) - state.ctimeMs > 2000n;
    const digest: string = await hashFile(file);
    if (settled) digests.set(file, [key, digest]);
    else digests.delete(file);
    return digest;
  };
}
