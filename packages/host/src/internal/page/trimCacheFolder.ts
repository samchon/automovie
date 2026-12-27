import { readdir, rm, stat } from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { trimCacheFiles } from "./trimCacheFiles";

/**
 * Drop the files of a cache folder that were touched longest ago, down to four
 * fifths of the limit once it is passed.
 *
 * @returns The bytes that are left.
 */
export async function trimCacheFolder(
  folder: string,
  limit: number,
): Promise<number> {
  const files: { readonly file: string; readonly size: number; readonly at: number }[] = [];
  for (const name of await readdir(folder).catch(absent<string[]>([]))) {
    const file: string = path.join(folder, name);
    // Another process may have dropped it meanwhile.
    const found = await stat(file).catch(absent(undefined));
    if (found !== undefined)
      files.push({ file, size: found.size, at: found.mtimeMs });
  }
  return trimCacheFiles(files, limit, (file) => rm(file));
}

/** Answer a missing file with a value, and throw every other error. */
function absent<T>(value: T): (error: unknown) => T {
  return (error: unknown): T => {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return value;
  };
}
