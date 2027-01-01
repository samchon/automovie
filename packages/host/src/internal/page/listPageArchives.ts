import type { Dirent, Stats } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import * as path from "node:path";

import { isProcessAlive } from "../file/isProcessAlive";
import { readErrorCode } from "../file/readErrorCode";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IStorageLimit } from "../production/IStorageLimit";
import type { IPageArchiveStore } from "./IPageArchiveStore";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { hasPageArchiveForm } from "./hasPageArchiveForm";
import { isPageArchiveProducer } from "./isPageArchiveProducer";

/**
 * List the archives of every producer and the results of the compiler in a
 * production's cache.
 *
 * A file counts only when it has the form the host gives it: its folder and name,
 * and for an archive also its content. The compiler alone reads its results, so
 * the host knows them by their place. Every other file, folder and link is passed
 * over, so whoever deletes by this list never touches a file of someone else.
 *
 * @param limit Skip header checks if even the upper bound fits. A trim then
 *   reports the conservative size and removes no archives.
 * @param now The present time, in milliseconds since 1970.
 */
export async function listPageArchives(
  root: string,
  now: number = Date.now(),
  limit?: IStorageLimit,
): Promise<IPageArchiveStore> {
  const cache: IProductionLayout["cache"] = readProductionLayout(
    path.resolve(root),
  ).cache;
  const producers: string[] = (await list(cache("archive")))
    .filter(
      (entry: Dirent): boolean =>
        entry.isDirectory() && isPageArchiveProducer(entry.name),
    )
    .map(({ name }: Dirent): string => name);

  const archives: IStoredPageArchive[] = [];
  const leftovers: IPageArchiveStore["leftovers"][number][] = [];
  /** Look at one entry. Another process may replace or drop it meanwhile. */
  async function visit(
    file: string,
    add: (status: Stats) => Promise<void>,
  ): Promise<void> {
    try {
      await add(await lstat(file));
    } catch (error) {
      if (readErrorCode(error) !== "ENOENT") throw error;
    }
  }

  for (const producer of producers) {
    const folder: string = path.join(cache("archive"), producer);
    for (const { name } of (await list(folder)).filter(
      (entry: Dirent): boolean => entry.isFile(),
    )) {
      const file: string = path.join(folder, name);
      await visit(file, async (state: Stats): Promise<void> => {
        if (/^[0-9a-f]{64}$/u.test(name)) {
          archives.push({
            file,
            producer,
            bytes: state.size,
            usedAt: state.mtimeMs,
            identity: fileIdentity(state),
          });
        } else if (isLeftover(name, now - state.mtimeMs))
          leftovers.push({ file, bytes: state.size, identity: fileIdentity(state) });
      });
    }
  }

  // Shared child scripts live beside bundle records, outside producer folders.
  const programs = cache("archive-programs");
  for (const entry of await list(programs)) {
    if (!entry.isFile() || !entry.name.startsWith("prepare-") || !isLeftover(entry.name, 0)) continue;
    const file = path.join(programs, entry.name);
    await visit(file, async (state) => {
      if (state.isFile()) leftovers.push({ file, bytes: state.size, identity: fileIdentity(state) });
    });
  }

  const compiler: string = cache("compiler");
  for (const entry of await list(compiler)) {
    const file: string = path.join(compiler, entry.name);
    if (entry.isFile() && /^[0-9a-f]{64}\.bin$/u.test(entry.name))
      await visit(file, async (state: Stats): Promise<void> => {
        archives.push({
          file,
          producer: "compiler",
          bytes: state.size,
          usedAt: state.mtimeMs,
          identity: fileIdentity(state),
        });
      });
    // The folder in which a write that never ended staged its bytes.
    else if (
      entry.isDirectory() &&
      /^\.render-(?:\d+x)?[A-Za-z0-9]{6}$/u.test(entry.name)
    )
      await visit(file, async (state: Stats): Promise<void> => {
        const owner = /^\.render-(\d+)x[A-Za-z0-9]{6}$/u.exec(entry.name)?.[1];
        if (!state.isDirectory() || now - state.mtimeMs <= STAGED_MS ||
            (owner && isProcessAlive(Number(owner)))) return;
        const contents = await list(file);
        if (contents.length !== 1 || contents[0]!.name !== "object" || !contents[0]!.isFile()) return;
        const object = await lstat(path.join(file, "object"));
        if (!object.isFile()) return;
        leftovers.push({ file, bytes: object.size, identity: fileIdentity(state), object: fileIdentity(object) });
      });
  }

  archives.sort(
    (a: IStoredPageArchive, b: IStoredPageArchive): number =>
      a.usedAt - b.usedAt,
  );
  if (
    limit !== undefined &&
    now - (archives[0]?.usedAt ?? now) <= (limit.maximumDays ?? Infinity) * 86_400_000 &&
    archives.reduce((sum, entry) => sum + entry.bytes, 0) <= (limit.maximumBytes ?? Infinity)
  )
    return { archives, leftovers };
  // A foreign file must never put a real archive over budget.
  const checked: IStoredPageArchive[] = [];
  for (const archive of archives) {
    const { file, producer, bytes } = archive;
    try {
      if (producer === "compiler" || (await hasPageArchiveForm(file, bytes, producer)))
        checked.push(archive);
    } catch (error) {
      if (readErrorCode(error) !== "ENOENT") throw error;
    }
  }
  return { archives: checked, leftovers };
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

/** The observed generation of a listed file. */
function fileIdentity(state: Stats): string {
  return `${state.dev}:${state.ino}:${state.size}:${state.mtimeMs}:${state.ctimeMs}`;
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
