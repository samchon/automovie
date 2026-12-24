import { lstat, rm } from "node:fs/promises";

import { readErrorCode } from "../file/readErrorCode";
import type { IPageArchiveLimit } from "./IPageArchiveLimit";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { listPageArchives } from "./listPageArchives";
import { readHeldPageArchives } from "./readHeldPageArchives";

/**
 * Bring the stored archives of a production within its limit.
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
  limit: IPageArchiveLimit,
  now: number = Date.now(),
): Promise<IPageArchiveTrim> {
  const { archives, leftovers }: IPageArchiveStore = await listPageArchives(
    root,
    now,
  );
  let total: number = archives.reduce(
    (sum: number, { bytes }: IStoredPageArchive): number => sum + bytes,
    0,
  );
  const maximumBytes: number = limit.maximumBytes ?? Infinity;
  const maximumAge: number = (limit.maximumDays ?? Infinity) * DAY;
  const dropped: IStoredPageArchive[] = [];
  const inUse: IStoredPageArchive[] = [];
  for (const archive of archives) {
    if (total <= maximumBytes && now - archive.usedAt <= maximumAge) break;
    // Read for each archive: a server may have begun to use it meanwhile.
    if (
      (await readHeldPageArchives(root)).has(archive.file) ||
      !(await drop(archive))
    ) {
      inUse.push(archive);
      continue;
    }
    dropped.push(archive);
    total -= archive.bytes;
  }
  for (const { file } of leftovers) await rm(file, { force: true });
  return {
    dropped,
    inUse,
    leftovers: leftovers.length,
    freed: [...dropped, ...leftovers].reduce(
      (sum: number, { bytes }: { readonly bytes: number }): number =>
        sum + bytes,
      0,
    ),
  };
}

/** Remove an archive unless it was used or replaced since it was listed. */
async function drop({ file, usedAt }: IStoredPageArchive): Promise<boolean> {
  try {
    if ((await lstat(file)).mtimeMs !== usedAt) return false;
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

/** Milliseconds of a day. */
const DAY: number = 24 * 60 * 60_000;
