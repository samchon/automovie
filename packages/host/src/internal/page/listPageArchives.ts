import type { Dirent, Stats } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import * as path from "node:path";

import { isProcessAlive } from "../file/isProcessAlive";
import { readErrorCode } from "../file/readErrorCode";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import type { IPageArchiveProducer } from "./IPageArchiveProducer";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { hasPageArchiveForm } from "./hasPageArchiveForm";
import { resolvePageArchiveProducer } from "./resolvePageArchiveProducer";

/**
 * List the archives of every producer in a production's cache.
 *
 * A file counts only when its folder, its name and its content have the form the
 * host gives them. Every other file, folder and link is passed over, so whoever
 * deletes by this list never touches a file of someone else.
 *
 * @param now The present time, in milliseconds since 1970.
 */
export async function listPageArchives(
  root: string,
  now: number = Date.now(),
): Promise<IPageArchiveStore> {
  const cache: IProductionLayout["cache"] = readProductionLayout(
    path.resolve(root),
  ).cache;
  const producers: IPageArchiveProducer[] = [HUMAN_SKIN_PRODUCER];
  for (const entry of await list(cache("archive"))) {
    const producer: IPageArchiveProducer | null = entry.isDirectory()
      ? resolvePageArchiveProducer(entry.name)
      : null;
    if (producer?.folder[0] === "archive") producers.push(producer);
  }

  const archives: IStoredPageArchive[] = [];
  const leftovers: { file: string; bytes: number }[] = [];
  for (const producer of producers) {
    const folder: string = path.join(
      cache(producer.folder[0]),
      ...producer.folder.slice(1),
    );
    for (const { name: version } of (await list(folder)).filter(
      (entry: Dirent): boolean =>
        entry.isDirectory() && /^v[1-9]\d{0,8}$/u.test(entry.name),
    ))
      for (const { name } of (await list(path.join(folder, version))).filter(
        (entry: Dirent): boolean => entry.isFile(),
      )) {
        const file: string = path.join(folder, version, name);
        try {
          const { size: bytes, mtimeMs }: Stats = await lstat(file);
          if (/^[0-9a-f]{64}$/u.test(name)) {
            if (await hasPageArchiveForm(file, bytes, producer, version))
              archives.push({
                file,
                producer: producer.name,
                version,
                bytes,
                usedAt: mtimeMs,
              });
          } else if (isLeftover(name, now - mtimeMs))
            leftovers.push({ file, bytes });
        } catch (error) {
          // Another process may have replaced or dropped it meanwhile.
          if (readErrorCode(error) !== "ENOENT") throw error;
        }
      }
  }
  archives.sort(
    (a: IStoredPageArchive, b: IStoredPageArchive): number =>
      a.usedAt - b.usedAt,
  );
  return { archives, leftovers };
}

/**
 * Whether no running preparation can still need a file: the program of a process
 * that has ended, or an unfinished archive that nobody has written for a day.
 */
function isLeftover(name: string, age: number): boolean {
  const pid: string | undefined = new RegExp(
    `^prepare-(\\d+)-${UUID}\\.cjs$`,
    "u",
  ).exec(name)?.[1];
  if (pid !== undefined) return !isProcessAlive(Number(pid));
  return new RegExp(`^${UUID}$`, "u").test(name) && age > STAGED_MS;
}

/** The entries of a folder, none when it does not exist. */
async function list(folder: string): Promise<Dirent[]> {
  try {
    return await readdir(folder, { withFileTypes: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return [];
    throw error;
  }
}

/** The form of `randomUUID`. */
const UUID: string =
  "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

/**
 * Milliseconds after which an unfinished archive counts as abandoned: a day,
 * far above the half hour a preparation may take by default.
 */
const STAGED_MS: number = 24 * 60 * 60_000;
