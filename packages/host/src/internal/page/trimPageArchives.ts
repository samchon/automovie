import { lstat, rm } from "node:fs/promises";

import type { IDropped } from "../file/IDropped";
import { dropUnused } from "../file/dropUnused";
import { readErrorCode } from "../file/readErrorCode";
import type { IStorageLimit } from "../production/IStorageLimit";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { listPageArchives } from "./listPageArchives";
import { readHeldPageArchives } from "./readHeldPageArchives";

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
      const held: ReadonlySet<string> = await readHeldPageArchives(root, records, archive.file);
      return !held.has(archive.file) && (await drop(archive));
    },
  );
  for (const { file } of leftovers)
    await rm(file, { recursive: true, force: true });
  return {
    dropped,
    inUse,
    kept: sumBytes(archives) - sumBytes(dropped),
    leftovers: leftovers.length,
    freed: sumBytes([...dropped, ...leftovers]),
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
    if (code === "ENOENT") return true;
    // Windows refuses to remove a file that another program has open.
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") return false;
    throw error;
  }
}
