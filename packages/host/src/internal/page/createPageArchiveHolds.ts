import { randomUUID } from "node:crypto";
import { appendFile, mkdir, rm, utimes } from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";

/**
 * Tell every process on this production which archives one server uses.
 *
 * The server keeps one file with a JSON text for each path in it, named after
 * its process. A page may ask for an archive again at any time, for example when
 * it is reloaded, so an archive stays in use until the server closes. A file
 * of a process that has ended no longer counts.
 */
export function createPageArchiveHolds(root: string): IPageArchiveHolds {
  const folder: string = path.resolve(
    readProductionLayout(root).cache(PAGE_ARCHIVE_HOLDS),
  );
  const record: string = path.join(folder, `${process.pid}-${randomUUID()}`);
  const held: Map<string, Promise<void>> = new Map();

  async function write(file: string): Promise<void> {
    // From the record's folder, so that the spelling of the root does not count.
    const place: string = path.relative(folder, file);
    try {
      await mkdir(folder, { recursive: true });
      await appendFile(record, JSON.stringify(place) + "\n");
    } catch (error) {
      if (!isReadOnly(error)) throw error;
    }
  }

  return {
    async hold(file: string): Promise<void> {
      let written: Promise<void> | undefined = held.get(file);
      if (written === undefined) held.set(file, (written = write(file)));
      await written;
      await touch(file);
    },
    async release(): Promise<void> {
      await Promise.allSettled(held.values());
      // A picture may have used an archive until now without the disk.
      await Promise.all([...held.keys()].map(touch));
      held.clear();
      await rm(record, { force: true });
    },
  };
}

/** Make now the last use of an archive, when it exists. */
async function touch(file: string): Promise<void> {
  const now: Date = new Date();
  try {
    await utimes(file, now, now);
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT" && !isReadOnly(error)) throw error;
  }
}

/** Whether the cache may not be written, so that nothing is dropped from it. */
function isReadOnly(error: unknown): boolean {
  return ["EROFS", "EACCES", "EPERM"].includes(readErrorCode(error) ?? "");
}
