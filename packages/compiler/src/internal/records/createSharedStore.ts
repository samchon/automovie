import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { ISharedStore } from "./ISharedStore";
import { SHARED_STORE } from "./SHARED_STORE";

/**
 * Default 256 MiB (`2^28` bytes) budget for a caller-owned shared invariant store:
 * one quarter of the `2^30`-byte default single-session capacity in `createStore`,
 * leaving room for active session heaps when multiple sessions share one store.
 */
const DEFAULT_CAPACITY: number = 268_435_456;

/**
 * Create a caller-owned bounded shared store for pure invariant compiler queries
 * (`edges.length === 0`).
 *
 * An entry belongs to the caller and stays until `close()`, because it is right for every
 * session. All entries are partitioned by `version` plus any session bundle digest. One that
 * does not fit into what is left of `capacity` is not stored and leaves the others untouched;
 * `capacity: 0` disables retention.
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
  const entries: Map<string, IAnswer> = new Map();
  /** The objects that hold the bytes of the answers. One that several of them hold counts once. */
  const charged: Set<object> = new Set();
  /** Per-store identities for custom generator objects and model factory functions. */
  let tokens: WeakMap<object, number> = new WeakMap();
  let nextToken: number = 0;
  let bytes: number = 0;
  let closed: boolean = false;

  function tokenOf(item: object): number {
    let token: number | undefined = tokens.get(item);
    if (token === undefined) {
      token = ++nextToken;
      tokens.set(item, token);
    }
    return token;
  }

  function identify(
    generators?: readonly unknown[],
    modelFactories?: object,
  ): string {
    const hasGenerators: boolean = generators !== undefined && generators.length > 0;
    const factoryEntries: [string, unknown][] = modelFactories === undefined
      ? []
      : Object.entries(modelFactories).filter(([, value]) => value !== undefined);
    if (!hasGenerators && factoryEntries.length === 0) return "";
    factoryEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const parts: string[] = [];
    if (hasGenerators) {
      const encoded: string = generators!
        .map((item) =>
          item !== null && (typeof item === "object" || typeof item === "function")
            ? String(tokenOf(item))
            : String(item),
        )
        .join(",");
      parts.push(`g:${encoded}`);
    }
    if (factoryEntries.length > 0) {
      const encoded: string = factoryEntries
        .map(([key, value]) => {
          const id: string = value !== null && (typeof value === "object" || typeof value === "function")
            ? String(tokenOf(value))
            : String(value);
          return `${key.length}:${key}=${id}`;
        })
        .join(",");
      parts.push(`f:${encoded}`);
    }
    return parts.join("|");
  }

  function compositeKey(
    name: string,
    codeVersion: string,
    inputVersion: string,
    installation: string = "",
  ): string {
    return `${name.length}:${name}|${version.length}:${version}|${codeVersion.length}:${codeVersion}|${installation.length}:${installation}|${inputVersion}`;
  }

  function read(
    name: string,
    codeVersion: string,
    inputVersion: string,
    installation: string = "",
  ): IAnswer | undefined {
    return entries.get(
      compositeKey(name, codeVersion, inputVersion, installation),
    );
  }

  function write(
    name: string,
    codeVersion: string,
    inputVersion: string,
    answer: IAnswer,
    owners: ReadonlyMap<object, number>,
    installation: string = "",
  ): void {
    if (closed || capacity === 0) return;
    const key: string = compositeKey(
      name,
      codeVersion,
      inputVersion,
      installation,
    );
    if (entries.has(key)) return;
    let owned: number = 0;
    let added: number = key.length > INLINE_KEY_LIMIT ? 2 * key.length : 0;
    for (const [owner, size] of owners) {
      owned += size;
      if (!charged.has(owner)) added += size;
    }
    if (owned < MIN_ENTRY_BYTES) added += MIN_ENTRY_BYTES - owned;
    if (bytes + added > capacity) return;
    for (const owner of owners.keys()) charged.add(owner);
    bytes += added;
    entries.set(key, answer);
  }

  function close(): void {
    closed = true;
    entries.clear();
    charged.clear();
    tokens = new WeakMap();
    nextToken = 0;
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
      identify,
      read,
      write,
    },
  };
}

/**
 * Minimum charge per stored entry, 8 bytes (one 64-bit reference slot), so even
 * zero-byte scalar answers consume budget and cannot grow unboundedly under a finite
 * capacity.
 */
const MIN_ENTRY_BYTES: number = 8;

/** Maximum composite key code units carried inside the base entry charge before charging key bytes explicitly. */
const INLINE_KEY_LIMIT: number = 128;
