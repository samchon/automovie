import { open, readdir, rm, stat } from "node:fs/promises";
import * as path from "node:path";

import { absent } from "../file/absent";
import { isProcessAlive } from "../file/isProcessAlive";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { PAGE_ARCHIVE_HOLDS } from "./PAGE_ARCHIVE_HOLDS";

/**
 * The absolute paths of the archives that running servers use, as `createPageArchiveHolds` records
 * them. The record of a process that has ended is removed.
 */
export async function readHeldPageArchives(
  root: string,
  records: Map<string, IRecord> = new Map(),
  candidate?: string,
  exclude?: string,
): Promise<ReadonlySet<string>> {
  const folder: string = path.resolve(
    readProductionLayout(root).cache(PAGE_ARCHIVE_HOLDS),
  );
  const held: Set<string> = new Set();
  const names = await readdir(folder).catch(absent<string[]>([]));
  if (records.size) {
    const present = new Set(names);
    for (const file of records.keys())
      if (!present.has(path.basename(file))) records.delete(file);
  }
  for (const name of names) {
    const pid: string | undefined = /^(\d+)-[0-9a-f-]{36}$/u.exec(name)?.[1];
    if (pid === undefined) continue;
    const record: string = path.join(folder, name);
    if (record === exclude) continue;
    if (!isProcessAlive(Number(pid))) {
      await rm(record, { force: true });
      continue;
    }
    const current = await stat(record).catch(absent(null));
    if (current === null) continue;
    let known = records.get(record);
    if (!known || known.size > current.size || known.inode !== current.ino ||
        (known.size === current.size && known.changed !== current.ctimeMs)) {
      known = { size: 0, changed: current.ctimeMs, inode: current.ino, paths: new Set() };
      records.set(record, known);
    }
    if (current.size > known.size) {
      const file = await open(record, "r").catch(absent(null));
      if (file === null) continue;
      try {
        const buffer: Buffer = Buffer.alloc(current.size - known.size);
        let used: number = 0;
        while (used < buffer.length) {
          const { bytesRead } = await file.read(
            buffer, used, buffer.length - used, known.size + used,
          );
          if (bytesRead === 0) break;
          used += bytesRead;
        }
        // Keep the cursor before an unfinished line, including partial UTF-8.
        const end: number = buffer.subarray(0, used).lastIndexOf(10) + 1;
        for (const line of buffer.toString("utf8", 0, end).split("\n").slice(0, -1))
          known.paths.add(path.resolve(folder, JSON.parse(line) as string));
        known.size += end;
        known.changed = current.ctimeMs;
      } finally {
        await file.close();
      }
    }
    if (candidate === undefined)
      for (const file of known.paths) held.add(file);
    else if (known.paths.has(candidate)) held.add(candidate);
  }
  return held;
}

/** A live server appends to one uniquely named record until release. */
interface IRecord {
  size: number;
  changed: number;
  readonly inode: number;
  readonly paths: Set<string>;
}
