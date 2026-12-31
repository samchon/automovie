import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import type { IPageArchiveMemory } from "./IPageArchiveMemory";

/**
 * Create the archive memory of one draw-page server.
 *
 * By default the kept archives take half of the memory budget. The other half
 * is for the archive that is being read. A kept archive stays until it is
 * replaced or the server closes. One that does not fit beside the kept ones is
 * served from the disk each time.
 */
export function createPageArchiveMemory(
  maximumBytes: number = Math.floor(MEMORY_BUDGET_BYTES / 2),
): IPageArchiveMemory {
  const entries: Map<string, IEntry> = new Map();
  let total: number = 0;

  function remove(key: string): void {
    const existing = entries.get(key);
    if (existing === undefined) return;
    entries.delete(key);
    total -= existing.size;
  }

  function write(key: string, bytes: Uint8Array): void {
    remove(key);
    if (total + bytes.byteLength > maximumBytes) return;
    entries.set(key, { size: bytes.byteLength, bytes });
    total += bytes.byteLength;
  }

  function clear(): void {
    entries.clear();
    total = 0;
  }

  function fits(key: string, size: number): boolean {
    const existing = entries.get(key);
    return existing ? existing.size === size : total + size <= maximumBytes;
  }

  function fill(
    key: string,
    size: number,
    load: () => Promise<Uint8Array | undefined>,
  ): Promise<Uint8Array | undefined> | undefined {
    if (!fits(key, size)) return undefined;
    const existing = entries.get(key);
    if (existing) return existing.pending ?? Promise.resolve(existing.bytes);
    const entry: IEntry = { size };
    total += size;
    entries.set(key, entry);
    entry.pending = Promise.resolve().then(load).then((bytes) => {
      // A replacement can finish while the old file is still being read.
      // Let a waiting writer open the new generation in that case.
      if (entries.get(key) !== entry || bytes?.byteLength !== size) return undefined;
      entry.bytes = bytes;
      return bytes;
    }).finally((): void => {
      delete entry.pending;
      // A replacement or clear may have detached this exact reservation.
      if (entry.bytes === undefined && entries.get(key) === entry) remove(key);
    });
    return entry.pending;
  }

  return {
    read: (key) => entries.get(key)?.bytes,
    write,
    fits,
    fill,
    delete: remove,
    clear,
  };
}

interface IEntry {
  readonly size: number;
  bytes?: Uint8Array;
  pending?: Promise<Uint8Array | undefined>;
}
