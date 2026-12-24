import { readFile, readdir, rm } from "node:fs/promises";
import * as path from "node:path";

import { isProcessAlive } from "../file/isProcessAlive";
import { readErrorCode } from "../file/readErrorCode";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";

/**
 * The absolute paths of the archives that running servers use, as `createPageArchiveHolds` records
 * them. The record of a process that has ended is removed.
 */
export async function readHeldPageArchives(
  root: string,
): Promise<ReadonlySet<string>> {
  const folder: string = path.resolve(
    readProductionLayout(root).cache(PAGE_ARCHIVE_HOLDS),
  );
  const held: Set<string> = new Set();
  for (const name of await readdir(folder).catch(absent<string[]>([]))) {
    const pid: string | undefined = /^(\d+)-[0-9a-f-]{36}$/u.exec(name)?.[1];
    if (pid === undefined) continue;
    const record: string = path.join(folder, name);
    if (!isProcessAlive(Number(pid))) {
      await rm(record, { force: true });
      continue;
    }
    const text: string = await readFile(record, "utf8").catch(absent(""));
    // The last piece is empty, or a line that is still being written. Its
    // archive is looked for only after the line is whole.
    for (const line of text.split("\n").slice(0, -1))
      held.add(path.resolve(folder, JSON.parse(line) as string));
  }
  return held;
}

/** Answer a missing file with a value, and throw every other error. */
function absent<T>(value: T): (error: unknown) => T {
  return (error: unknown): T => {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return value;
  };
}
