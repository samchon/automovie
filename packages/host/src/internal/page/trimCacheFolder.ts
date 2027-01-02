import type { BigIntStats } from "node:fs";
import { lstat, readdir, rm } from "node:fs/promises";
import * as path from "node:path";

import { absent } from "../file/absent";
import { trimCacheFiles } from "./trimCacheFiles";
import { withArchiveTicket } from "./withArchiveTicket";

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
  const generations = new Map<string, string>();
  for (const name of await readdir(folder).catch(absent<string[]>([]))) {
    // Only committed stage addresses belong to this cache. UUID files are
    // private to a writer and must never be considered for eviction.
    if (!/^[0-9a-f]{64}$/u.test(name)) continue;
    const file: string = path.join(folder, name);
    // Another process may have dropped it meanwhile.
    const found = await lstat(file, { bigint: true }).catch(absent(undefined));
    if (!found?.isFile()) continue;
    files.push({ file, size: Number(found.size), at: Number(found.mtimeMs) });
    generations.set(file, generation(found));
  }
  return trimCacheFiles(files, limit, async (file) =>
    (await withArchiveTicket(file, false, async () => {
      const current = await lstat(file, { bigint: true });
      if (!current.isFile() || generation(current) !== generations.get(file)) return false;
      await rm(file);
      return true;
    })) ?? false,
  );
}

function generation(info: BigIntStats): string {
  return `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`;
}
