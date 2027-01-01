import { randomUUID } from "node:crypto";
import { appendFile, lstat, mkdir, rm } from "node:fs/promises";
import * as path from "node:path";

import { absent } from "../file/absent";
import { isReadOnlyError } from "../file/isReadOnlyError";
import { touchFile } from "../file/touchFile";
import { assertUnlinkedDirectory } from "../publication/assertUnlinkedDirectory";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";
import { readHeldPageArchives } from "./readHeldPageArchives";
import { releasePageArchiveHolds } from "./releasePageArchiveHolds";
import { withArchiveTicket } from "./withArchiveTicket";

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
  const peers: Parameters<typeof readHeldPageArchives>[1] = new Map();
  let pending = Promise.resolve();
  async function renew(file: string): Promise<void> {
    if (!(await lstat(file).catch(absent(null)))?.isFile()) return;
    // Under the file ticket, a peer's hold protects its exact timestamps.
    // Only an exclusive holder can renew without invalidating a live revision.
    const other = await readHeldPageArchives(root, peers, file, record);
    if (!other.has(file)) await touchFile(file);
  }

  async function write(file: string): Promise<void> {
    // From the record's folder, so that the spelling of the root does not count.
    const place: string = path.relative(folder, file);
    try {
      await mkdir(folder, { recursive: true });
      await assertUnlinkedDirectory(path.dirname(file), { root, create: true });
      await withArchiveTicket(file, true, async () => {
        // A split append cannot interleave with another path in this record.
        const writing = pending.then(async () => {
          await appendFile(record, JSON.stringify(place) + "\n");
          await renew(file);
        });
        pending = writing.catch(() => undefined);
        await writing;
      });
    } catch (error) {
      if (!isReadOnlyError(error)) throw error;
    }
  }

  return {
    async hold(file: string): Promise<void> {
      let written: Promise<void> | undefined = held.get(file);
      if (written === undefined) held.set(file, (written = write(file)));
      try {
        await written;
      } catch (error) {
        if (held.get(file) === written) held.delete(file);
        throw error;
      }
    },
    async release(): Promise<void> {
      await releasePageArchiveHolds(held, async (file) => {
        try {
          await withArchiveTicket(file, true, () => renew(file));
        } catch (error) {
          if (!isReadOnlyError(error) && (error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
      }, () => rm(record, { force: true }));
    },
  };
}
