import { lstat, rm, rmdir } from "node:fs/promises";
import * as path from "node:path";

import type { IDropped } from "../file/IDropped";
import { dropUnused } from "../file/dropUnused";
import { readErrorCode } from "../file/readErrorCode";
import type { IStorageLimit } from "../production/IStorageLimit";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { listPageArchives } from "./listPageArchives";
import { readHeldPageArchives } from "./readHeldPageArchives";
import { withArchiveTicket } from "./withArchiveTicket";

/**
 * Bring the stored archives and compiler results of a production within their
 * limit.
 *
 * Archives whose last use is too long ago go first, then those unused for
 * longest until the rest fits. An archive that a running server uses stays, also
 * when the limit is then exceeded. An archive that is dropped is prepared again
 * when a page asks for it. Files that a stopped preparation left go too.
 *
 * @param now The present time, in milliseconds since 1970.
 */
export async function trimPageArchives(
  root: string,
  limit: IStorageLimit,
  now: number = Date.now(),
): Promise<IPageArchiveTrim> {
  const { archives, leftovers }: IPageArchiveStore = await listPageArchives(
    root,
    now,
    limit,
  );
  const records: Parameters<typeof readHeldPageArchives>[1] = new Map();
  const { dropped, inUse }: IDropped<IStoredPageArchive> = await dropUnused(
    archives,
    limit,
    now,
    async (archive: IStoredPageArchive): Promise<boolean> => {
      // Read holds fresh right before each unlink candidate because in-place
      // appends to an existing hold record do not update the parent directory mtime.
      return (await withArchiveTicket(archive.file, false, async () => {
        const held = await readHeldPageArchives(root, records, archive.file);
        return !held.has(archive.file) && (await drop(archive));
      })) ?? false;
    },
  );
  const removed: IPageArchiveStore["leftovers"][number][] = [];
  for (const leftover of leftovers) {
    const { file, identity, object } = leftover;
    try {
      const state = await lstat(file);
      if (`${state.dev}:${state.ino}:${state.size}:${state.mtimeMs}:${state.ctimeMs}` !== identity) continue;
      if (object !== undefined) {
        if (!state.isDirectory()) continue;
        const staged = path.join(file, "object");
        const item = await lstat(staged);
        if (!item.isFile() ||
            `${item.dev}:${item.ino}:${item.size}:${item.mtimeMs}:${item.ctimeMs}` !== object) continue;
        await rm(staged);
        await rmdir(file);
      } else if (state.isFile()) await rm(file);
      else continue;
      removed.push(leftover);
    } catch (error) {
      if (readErrorCode(error) !== "ENOENT") throw error;
    }
  }
  return {
    dropped,
    inUse,
    kept: sumBytes(archives) - sumBytes(dropped),
    leftovers: removed.length,
    freed: sumBytes([...dropped, ...removed]),
  };
}

function sumBytes(files: readonly { readonly bytes: number }[]): number {
  return files.reduce((sum, { bytes }): number => sum + bytes, 0);
}

/** Remove an archive unless it was used or replaced since it was listed. */
async function drop({ file, usedAt, identity }: IStoredPageArchive): Promise<boolean> {
  try {
    const state = await lstat(file);
    if (identity !== undefined) {
      const current: string = `${state.dev}:${state.ino}:${state.size}:${state.mtimeMs}:${state.ctimeMs}`;
      if (current !== identity) return false;
    } else if (state.mtimeMs !== usedAt) return false;
    await rm(file);
    return true;
  } catch (error) {
    const code: string | undefined = readErrorCode(error);
    // Another trim was faster.
    if (code === "ENOENT") return false;
    // Windows refuses to remove a file that another program has open.
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") return false;
    throw error;
  }
}
