import type { BigIntStats } from "node:fs";
import { stat } from "node:fs/promises";

import { hashFile } from "./hashFile";
import { readErrorCode } from "./readErrorCode";

/**
 * Hash one of the many files of a package, or null when the manifest names a
 * file or a folder that holds no bytes.
 *
 * A digest is kept for the life of the process and answers again while the
 * file's size and times stay equal. A file changed less than two seconds before
 * it was read is hashed again, because a file system may record two changes in
 * that span with one time (FAT keeps two seconds).
 */
export async function hashInstalledFile(file: string): Promise<string | null> {
  let state: BigIntStats;
  try {
    state = await stat(file, { bigint: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  if (!state.isFile()) return null;
  const key: string = `${state.size}:${state.mtimeNs}:${state.ctimeNs}`;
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
}

const digests: Map<string, readonly [key: string, digest: string]> = new Map();
