import { utimes } from "node:fs/promises";

import { isReadOnlyError } from "./isReadOnlyError";
import { readErrorCode } from "./readErrorCode";

/**
 * Make now the time of a file's last use, when the file exists and its place may
 * be written. Nothing is dropped from a place that may not be written.
 */
export async function touchFile(file: string): Promise<void> {
  const now: Date = new Date();
  try {
    await utimes(file, now, now);
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT" && !isReadOnlyError(error))
      throw error;
  }
}
