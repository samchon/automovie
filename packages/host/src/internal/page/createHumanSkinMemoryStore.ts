import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import type { IHumanSkinMemoryStore } from "./IHumanSkinMemoryStore";

/**
 * Create a byte-bounded archive memory evicting the least recently used entry.
 *
 * By default the kept archives take half of the memory budget. The other half
 * is for the archive that is being read. An archive that does not fit is
 * served from the disk each time.
 * `Map` iteration order is insertion order, so deleting and re-inserting a
 * read entry moves it behind entries not read since.
 */
export function createHumanSkinMemoryStore(
  maximumBytes: number = Math.floor(MEMORY_BUDGET_BYTES / 2),
): IHumanSkinMemoryStore {
  const entries: Map<string, Uint8Array> = new Map();
  let total: number = 0;
  // A publication can race an open even when no entry was retained.
  let generation: symbol = Symbol();

  function read(key: string): Uint8Array | undefined {
    const bytes: Uint8Array | undefined = entries.get(key);
    if (bytes === undefined) return undefined;
    entries.delete(key);
    entries.set(key, bytes);
    return bytes;
  }

  function remove(key: string): void {
    const existing: Uint8Array | undefined = entries.get(key);
    if (existing === undefined) return;
    entries.delete(key);
    total -= existing.byteLength;
  }

  function write(key: string, bytes: Uint8Array): void {
    remove(key);
    if (bytes.byteLength > maximumBytes) return;
    while (total + bytes.byteLength > maximumBytes) {
      const eldest: string = entries.keys().next().value!;
      total -= entries.get(eldest)!.byteLength;
      entries.delete(eldest);
    }
    entries.set(key, bytes);
    total += bytes.byteLength;
  }

  function clear(): void {
    generation = Symbol();
    entries.clear();
    total = 0;
  }

  function beginFill(key: string): (bytes: Uint8Array) => void {
    const started: symbol = generation;
    return (bytes: Uint8Array): void => {
      if (started === generation) write(key, bytes);
    };
  }

  function invalidate(key: string): void {
    generation = Symbol();
    remove(key);
  }

  return { read, write, beginFill, delete: invalidate, clear };
}
