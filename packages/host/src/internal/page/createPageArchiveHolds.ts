import { randomUUID } from "node:crypto";
import { appendFile, mkdir, rm } from "node:fs/promises";
import * as path from "node:path";

import { isReadOnlyError } from "../file/isReadOnlyError";
import { touchFile } from "../file/touchFile";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";
import { releasePageArchiveHolds } from "./releasePageArchiveHolds";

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
  const touched: Set<string> = new Set();

  async function write(file: string): Promise<void> {
    // From the record's folder, so that the spelling of the root does not count.
    const place: string = path.relative(folder, file);
    try {
      await mkdir(folder, { recursive: true });
      await appendFile(record, JSON.stringify(place) + "\n");
    } catch (error) {
      if (!isReadOnlyError(error)) throw error;
    }
  }

  return {
    async hold(file: string): Promise<void> {
      let written: Promise<void> | undefined = held.get(file);
      if (written === undefined) held.set(file, (written = write(file)));
      await written;
      // Renew the last use once for this server; release renews it at close.
      if (!touched.has(file)) {
        await touchFile(file);
        touched.add(file);
      }
    },
    async release(): Promise<void> {
      await releasePageArchiveHolds(held, touchFile, () => rm(record, { force: true }));
    },
  };
}
