import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { ISharedEntry } from "./ISharedEntry";
import type { ISharedStore } from "./ISharedStore";
import type { ISieve } from "./ISieve";
import { SHARED_STORE } from "./SHARED_STORE";
import { sieve } from "./sieve";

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
 * Enforces `capacity` in bytes with the queue of `sieve`, partitions all
 * entries by `version` plus any session bundle digest, and releases every entry on
 * `close()`. An entry whose measured size exceeds `capacity` is not stored and leaves
 * existing entries untouched; `capacity: 0` disables retention.
 *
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
  let queue: ISieve<ISharedEntry> = { queued: 0 };

  function compositeKey(
    name: string,
    codeVersion: string,
    inputVersion: string,
  ): string {
    return `${name.length}:${name}|${version.length}:${version}|${codeVersion.length}:${codeVersion}|${inputVersion}`;
  }

  function evictOne(): boolean {
    const entry: ISharedEntry | undefined = sieve.next(queue);
    if (!entry) return false;
    entries.delete(entry.key);
    bytes -= entry.bytes;
    release(entry.owners);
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
      queued: false,
      visited: false,
    };
    entries.set(key, entry);
    sieve.insert(queue, entry);
  }

  function close(): void {
    closed = true;
    entries.clear();
    charges.clear();
    queue = { queued: 0 };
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
