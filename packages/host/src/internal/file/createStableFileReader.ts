import type { BigIntStats } from "node:fs";
import * as fs from "node:fs/promises";

import { readErrorCode } from "./readErrorCode";

/**
 * Read each file once while it stays the same file with the same bytes.
 *
 * A missing file is asked of `read` every time.
 *
 * @param read Reads a file.
 * @param changed Refuses a file that changed while it was read. Without it the
 *   value is returned and the next question reads the file again.
 * @param inspect Checks the same status used for the identity before opening the file.
 */
export function createStableFileReader<Value>(
  read: (file: string) => Promise<Value>,
  changed?: (file: string) => Error,
  inspect?: (file: string, info: BigIntStats) => void,
): (file: string) => Promise<Value> {
  const kept: Map<string, IStableFile<Value>> = new Map();
  return async (file: string): Promise<Value> => {
    const stamp: string | null = await readStamp(file, inspect);
    if (stamp === null) return read(file);
    const known: IStableFile<Value> | undefined = kept.get(file);
    if (known?.stamp === stamp) return known.value;
    const value: Value = await read(file);
    if ((await readStamp(file)) === stamp) kept.set(file, { stamp, value });
    else if (changed !== undefined) throw changed(file);
    return value;
  };
}

/** The identity of a file, or `null` when it is missing. */
async function readStamp(
  file: string,
  inspect?: (file: string, info: BigIntStats) => void,
): Promise<string | null> {
  try {
    const info: BigIntStats = await fs.stat(file, { bigint: true });
    inspect?.(file, info);
    return `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`;
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  }
}

/** What a file gave and the identity it was read under. */
interface IStableFile<Value> {
  /** Device, inode, size and modification and change times. */
  readonly stamp: string;
  readonly value: Value;
}
