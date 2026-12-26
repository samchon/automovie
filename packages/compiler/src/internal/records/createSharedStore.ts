import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { ISharedEntry } from "./ISharedEntry";
import type { ISharedStore } from "./ISharedStore";
import { SHARED_STORE } from "./SHARED_STORE";

/**
 * Default 256 MiB (`2^28` bytes) budget for a caller-owned shared invariant store:
 * one quarter of the `2^30`-byte default single-session capacity in `createStore`,
 * leaving room for active session heaps when multiple sessions share one store.
 */
const DEFAULT_CAPACITY: number = AutoMovieGeometryMath.pow(2, 28);

/**
 * Minimum charge per stored entry, 8 bytes (one 64-bit reference slot), so even
 * zero-byte scalar answers consume budget and cannot grow unboundedly under a finite
 * capacity.
 */
const MIN_ENTRY_BYTES: number = 8;

/** Maximum composite key code units carried inside the base entry charge before charging key bytes explicitly. */
const INLINE_KEY_LIMIT: number = 128;

/**
 * Create a caller-owned bounded shared store for pure invariant compiler queries
 * (`edges.length === 0`).
 *
 * Uses single-hand SIEVE eviction to enforce `capacity` in bytes, partitions all
 * entries by `version` plus any session bundle digest, and releases every entry on
 * `close()`. An entry whose measured size exceeds `capacity` is not stored and leaves
 * existing entries untouched; `capacity: 0` disables retention.
 *
 * @reference [SIEVE (Zhang et al., NSDI 2024)](https://www.usenix.org/conference/nsdi24/presentation/zhang-yazhuo):
 *   single-hand FIFO eviction with visited bits.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): durability-gated cross-session
 *   sharing of invariant query results.
 */
export function createSharedStore(
  props: IAutoMovieCompilerSharedStore.IProps = {},
): ISharedStore {
  const capacity: number = props.capacity ?? DEFAULT_CAPACITY;
  if (
    capacity < 0 ||
    (capacity !== Infinity && !Number.isSafeInteger(capacity))
  )
    throw new RangeError("Expected a nonnegative byte capacity");
  const version: string = props.version ?? "";
  const entries: Map<string, ISharedEntry> = new Map();
  const charges: Map<object, { readonly bytes: number; references: number }> = new Map();
  let bytes: number = 0;
  let closed: boolean = false;
  let newest: ISharedEntry | undefined;
  let oldest: ISharedEntry | undefined;
  let hand: ISharedEntry | undefined;

  function compositeKey(
    name: string,
    codeVersion: string,
    inputVersion: string,
  ): string {
    return `${name.length}:${name}|${version.length}:${version}|${codeVersion.length}:${codeVersion}|${inputVersion}`;
  }

  function insert(entry: ISharedEntry): void {
    entry.visited = false;
    entry.newer = undefined;
    entry.older = newest;
    if (newest) newest.newer = entry;
    else oldest = entry;
    newest = entry;
  }

  function remove(entry: ISharedEntry): void {
    if (hand === entry) hand = entry.newer;
    if (entry.newer) entry.newer.older = entry.older;
    else newest = entry.older;
    if (entry.older) entry.older.newer = entry.newer;
    else oldest = entry.newer;
    entry.newer = undefined;
    entry.older = undefined;
  }

  function evictOne(): boolean {
    let cursor: ISharedEntry | undefined = hand ?? oldest;
    while (cursor?.visited) {
      cursor.visited = false;
      cursor = cursor.newer ?? oldest;
    }
    if (!cursor) return false;
    hand = cursor.newer;
    remove(cursor);
    entries.delete(cursor.key);
    bytes -= cursor.bytes;
    release(cursor.owners);
    return true;
  }

  function retain(owners: ReadonlyMap<object, number>): void {
    for (const [owner, size] of owners) {
      const held = charges.get(owner);
      if (held) ++held.references;
      else {
        charges.set(owner, { bytes: size, references: 1 });
        bytes += size;
      }
    }
  }

  function release(owners: ReadonlyMap<object, number>): void {
    for (const owner of owners.keys()) {
      const held = charges.get(owner)!;
      if (--held.references > 0) continue;
      bytes -= held.bytes;
      charges.delete(owner);
    }
  }

  function read(
    name: string,
    codeVersion: string,
    inputVersion: string,
  ): IAnswer | undefined {
    if (closed || capacity === 0) return undefined;
    const entry: ISharedEntry | undefined = entries.get(
      compositeKey(name, codeVersion, inputVersion),
    );
    if (!entry) return undefined;
    entry.visited = true;
    return entry.answer;
  }

  function write(
    name: string,
    codeVersion: string,
    inputVersion: string,
    answer: IAnswer,
    owners: ReadonlyMap<object, number>,
  ): void {
    if (closed || capacity === 0) return;
    const key: string = compositeKey(name, codeVersion, inputVersion);
    const keyBytes: number = key.length > INLINE_KEY_LIMIT ? 2 * key.length : 0;
    let owned: number = 0;
    for (const size of owners.values()) owned += size;
    const own: number = (owned < MIN_ENTRY_BYTES ? MIN_ENTRY_BYTES - owned : 0) + keyBytes;
    if (owned + own > capacity) return;
    const existing: ISharedEntry | undefined = entries.get(key);
    if (existing) {
      existing.visited = true;
      return;
    }
    // The newcomer holds its owners before the sweep, so evicting another holder of one
    // frees nothing that has to be charged again. Alone it fits, so the sweep always ends.
    retain(owners);
    bytes += own;
    while (bytes > capacity && evictOne()) {
      // SIEVE sweep until within budget.
    }
    const entry: ISharedEntry = {
      key,
      answer,
      bytes: own,
      owners,
      visited: false,
    };
    entries.set(key, entry);
    insert(entry);
  }

  function close(): void {
    closed = true;
    entries.clear();
    charges.clear();
    newest = undefined;
    oldest = undefined;
    hand = undefined;
    bytes = 0;
  }

  return {
    get capacity(): number {
      return capacity;
    },
    get version(): string {
      return version;
    },
    get bytes(): number {
      return bytes;
    },
    get size(): number {
      return entries.size;
    },
    close,
    [SHARED_STORE]: {
      read,
      write,
    },
  };
}
