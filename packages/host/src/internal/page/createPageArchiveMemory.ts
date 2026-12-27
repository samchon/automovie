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
  const entries: Map<string, Uint8Array> = new Map();
  let total: number = 0;
  // A publication can race an open even when no entry was retained.
  let generation: symbol = Symbol();

  function remove(key: string): void {
    const existing: Uint8Array | undefined = entries.get(key);
    if (existing === undefined) return;
    entries.delete(key);
    total -= existing.byteLength;
  }

  function write(key: string, bytes: Uint8Array): void {
    remove(key);
    if (total + bytes.byteLength > maximumBytes) return;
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

  return {
    read: (key) => entries.get(key),
    write,
    beginFill,
    delete: invalidate,
    clear,
  };
}
