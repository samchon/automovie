import type { IHumanSkinMemoryStore } from "./IHumanSkinMemoryStore";

/**
 * Create a byte-bounded archive memory evicting the least recently used entry.
 *
 * The default budget holds two maximum-size archives: one host serves few
 * distinct subjects per invocation, and compact archives fit many times over.
 * `Map` iteration order is insertion order, so deleting and re-inserting a
 * read entry moves it behind entries not read since.
 */
export function createHumanSkinMemoryStore(
  maximumBytes: number = DEFAULT_MAXIMUM_BYTES,
): IHumanSkinMemoryStore {
  const entries: Map<string, Uint8Array> = new Map();
  let total: number = 0;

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
    entries.clear();
    total = 0;
  }

  return { read, write, delete: remove, clear };
}

/** Two maximum-size archives, 2 GiB. */
const DEFAULT_MAXIMUM_BYTES: number = 2 * 1024 * 1024 * 1024;
