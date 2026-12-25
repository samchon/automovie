import { lstat, rm, stat } from "node:fs/promises";
import * as path from "node:path";

import type { IDropped } from "../file/IDropped";
import { dropUnused } from "../file/dropUnused";
import { readErrorCode } from "../file/readErrorCode";
import type { IStorageLimit } from "../production/IStorageLimit";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";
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
  );
  const holdsFolder: string = path.resolve(
    readProductionLayout(root).cache(PAGE_ARCHIVE_HOLDS),
  );
  async function readHoldsMtime(): Promise<number> {
    try {
      return (await stat(holdsFolder)).mtimeMs;
    } catch (error) {
      if (readErrorCode(error) === "ENOENT") return -1;
      throw error;
    }
  }
  let holdsMtime: number = await readHoldsMtime();
  let held: ReadonlySet<string> = await readHeldPageArchives(root);

  const { dropped, inUse }: IDropped<IStoredPageArchive> = await dropUnused(
    archives,
    limit,
    now,
    async (archive: IStoredPageArchive): Promise<boolean> => {
      // Refresh held set only when the holds directory changed; any file newly
      // held in place also bumps its own mtimeMs which `drop` rejects.
      const currentMtime: number = await readHoldsMtime();
      if (currentMtime !== holdsMtime) {
        holdsMtime = currentMtime;
        held = await readHeldPageArchives(root);
      }
      return !held.has(archive.file) && (await drop(archive));
    },
  );
  for (const { file } of leftovers)
    await rm(file, { recursive: true, force: true });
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
