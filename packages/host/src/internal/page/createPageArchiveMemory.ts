import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import type { IPageArchiveMemory } from "./IPageArchiveMemory";

/**
 * Create the archive memory of one draw-page server.
 *
 * By default the kept archives take half of the memory budget. The other half
 * is for the archive that is being read. A kept archive stays until it is
 * replaced or the server closes. One that does not fit beside the kept ones is
 * served from the disk each time. When a generation is supplied, a retained
 * entry answers only for that generation; an absent generation (a gone file)
 * keeps the retained bytes.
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

  function matches(entry: IEntry, generation: string | undefined): boolean {
    return (
      generation === undefined ||
      entry.generation === undefined ||
      entry.generation === generation
    );
  }

  function write(
    key: string,
    bytes: Uint8Array,
    generation?: string,
  ): void {
    remove(key);
    if (total + bytes.byteLength > maximumBytes) return;
    entries.set(key, {
      size: bytes.byteLength,
      bytes,
      ...(generation === undefined ? {} : { generation }),
    });
    total += bytes.byteLength;
  }

  function clear(): void {
    entries.clear();
    total = 0;
  }

  function fits(key: string, size: number, generation?: string): boolean {
    const existing = entries.get(key);
    if (existing && matches(existing, generation)) return existing.size === size;
    if (existing) return total - existing.size + size <= maximumBytes;
    return total + size <= maximumBytes;
  }

  function fill(
    key: string,
    size: number,
    load: () => Promise<Uint8Array | undefined>,
    generation?: string,
  ): Promise<Uint8Array | undefined> | undefined {
    const prior = entries.get(key);
    if (prior && !matches(prior, generation)) remove(key);
    if (!fits(key, size, generation)) return undefined;
    const existing = entries.get(key);
    if (existing) return existing.pending ?? Promise.resolve(existing.bytes);
    const entry: IEntry = {
      size,
      ...(generation === undefined ? {} : { generation }),
    };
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
    read: (key, generation) => {
      const entry = entries.get(key);
      if (entry === undefined || !matches(entry, generation)) return undefined;
      return entry.bytes;
    },
    write,
    fits,
    fill,
    delete: remove,
    clear,
  };
}

interface IEntry {
  readonly size: number;
  readonly generation?: string;
  bytes?: Uint8Array;
  pending?: Promise<Uint8Array | undefined>;
}
