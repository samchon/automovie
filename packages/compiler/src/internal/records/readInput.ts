import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAsked } from "./IAsked";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { ownInput } from "./ownInput";

/** Take version and identity of the input of a call, excluding any hint via `query.key`. */
export function readInput(
  store: IStore,
  query: IQuery,
  key: IAutoMovieCompilerContentKey<unknown>,
): IAsked {
  const canonical: unknown = query.key ? query.key(key.input) : key.input;
  const version: string = versionOf(store, canonical);
  return {
    version,
    identity: query.identity ? query.identity(key.input) : version,
    own: () => {
      const owned = ownInput(store, canonical);
      if (owned.sawAccessor && versionOf(store, owned.key.input) !== version)
        throw new TypeError("Unstable getter changed compiler input while reading");
      return owned;
    },
    ...(query.key ? { live: key } : {}),
  };
}

/**
 * A scalar is its own version. Its type stands before it, so that no two values share one.
 * A kept answer resolves its cached content version in O(1) without re-encoding.
 */
function versionOf(store: IStore, value: unknown): string {
  if (value === null) return "null";
  switch (typeof value) {
    case "undefined":
      return "undefined";
    case "boolean":
      return `boolean:${value}`;
    case "number":
      return Object.is(value, -0) ? "number:-0" : `number:${value}`;
    case "bigint": {
      const text: string = String(value);
      return text.length > MAX_INLINE_SCALAR_KEY
        ? `bigint-digest:${AutoMovieGeometryPicture.digestAutoMovieBytes(Plain.encodePlainContent(value).bytes)}`
        : `bigint:${text}`;
    }
    case "string":
      return value.length > MAX_INLINE_SCALAR_KEY
        ? `string-digest:${AutoMovieGeometryPicture.digestAutoMovieBytes(Plain.encodePlainContent(value).bytes)}`
        : `string:${value}`;
    case "object": {
      const kept: IKept | undefined = store.kept.get(value);
      if (kept !== undefined) return kept.version;
      return `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(Plain.encodePlainContent(value, store.handles, partDigestLookup(store)).bytes)}`;
    }
    case "function":
    case "symbol":
    default:
      throw new TypeError(
        "A compiler value cannot retain a function or symbol",
      );
  }
}

/** Session-local cache symbols stored strictly on each `store.kept` instance (zero module caches). */
const PART_DIGESTS: unique symbol = Symbol("partDigests");
const INDEXED_KEPT: unique symbol = Symbol("indexedKept");

interface IKeptWithParts extends WeakMap<object, IKept> {
  [PART_DIGESTS]?: WeakMap<object, { readonly digest: string | null }>;
  [INDEXED_KEPT]?: WeakSet<object>;
}

/** Maximum scalar string/bigint length kept inline in a record version before hashing to a bounded canonical digest. */
const MAX_INLINE_SCALAR_KEY: number = 64;

/** Minimum encoded byte size at which `Plain.encodePlainContent` replaces a nested object with its digest. */
const PLAIN_LARGE_BYTES: number = 1024;

/** Encoded size of one digested-part reference (`tag(1) + length(8) + 71*2 UTF-16 bytes`). */
const MIN_DIGESTED_BYTES: number = 151;

/** Minimum raw byte length for a typed array or ArrayBuffer to potentially reach `PLAIN_LARGE_BYTES`. */
const MIN_LARGE_BUFFER_BYTES: number = 960;

const NULL_DIGEST: { readonly digest: null } = { digest: null };

/**
 * Provide a `kept` digest lookup for `Plain.encodePlainContent` that also
 * caches maximal `>= PLAIN_LARGE` sub-object digests inside compiler-owned
 * `store.kept` values whose own outer encoding collapsed below `PLAIN_LARGE`
 * after large children were replaced by 151-byte digests (for example,
 * `AutoMoviePhysicsClearancePreparing.IPrepared` `{ balls, cores, faults, links, trees }`).
 */
function partDigestLookup(store: IStore): {
  get(item: object): { readonly digest: string | null } | undefined;
} {
  const keptMap: IKeptWithParts = store.kept as IKeptWithParts;
  let partDigests: WeakMap<object, { readonly digest: string | null }> | undefined =
    keptMap[PART_DIGESTS];
  let indexed: WeakSet<object> | undefined = keptMap[INDEXED_KEPT];
  if (partDigests === undefined) {
    partDigests = new WeakMap();
    keptMap[PART_DIGESTS] = partDigests;
  }
  if (indexed === undefined) {
    indexed = new WeakSet();
    keptMap[INDEXED_KEPT] = indexed;
  }
  const parts: WeakMap<object, { readonly digest: string | null }> = partDigests;
  const seen: WeakSet<object> = indexed;

  const lookup = {
    get(item: object): { readonly digest: string | null } | undefined {
      const kept: IKept | undefined = store.kept.get(item);
      if (kept !== undefined) {
        const digest: string | null = kept.digest;
        if (digest !== null) return { digest };
        if (!seen.has(item)) {
          seen.add(item);
          if (ownedBytesOf(kept) >= MIN_DIGESTED_BYTES)
            indexChildren(item, store, parts, lookup);
        }
        return NULL_DIGEST;
      }
      return parts.get(item);
    },
  };
  return lookup;
}

function ownedBytesOf(kept: IKept): number {
  let total: number = 0;
  for (const size of kept.owners.values()) total += size;
  return total;
}

/**
 * Index maximal `>= PLAIN_LARGE` descendants of a compiler-owned `store.kept`
 * object whose outer encoding collapsed below `PLAIN_LARGE`. Stops at any node
 * already in `store.kept` or `parts`, any node with `bytes.length >= PLAIN_LARGE`
 * (cached with its exact digest), and any node with `bytes.length < MIN_DIGESTED_BYTES`
 * (which cannot contain any collapsed `>= PLAIN_LARGE` descendant).
 */
function indexChildren(
  parent: object,
  store: IStore,
  parts: WeakMap<object, { readonly digest: string | null }>,
  lookup: { get(item: object): { readonly digest: string | null } | undefined },
): void {
  const visitChild = (child: unknown): void => {
    if (child === null || typeof child !== "object") return;
    if (store.kept.has(child) || parts.has(child)) return;
    if (ArrayBuffer.isView(child) || child instanceof ArrayBuffer) {
      if (child.byteLength < MIN_LARGE_BUFFER_BYTES) return;
      const { bytes } = Plain.encodePlainContent(child, undefined, lookup);
      if (bytes.length >= PLAIN_LARGE_BYTES)
        parts.set(child, { digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes) });
      return;
    }
    const { bytes } = Plain.encodePlainContent(child, undefined, lookup);
    if (bytes.length >= PLAIN_LARGE_BYTES) {
      parts.set(child, { digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes) });
      return;
    }
    if (bytes.length >= MIN_DIGESTED_BYTES) {
      parts.set(child, NULL_DIGEST);
      indexChildren(child, store, parts, lookup);
    }
  };

  if (Array.isArray(parent)) {
    for (let i: number = 0; i < parent.length; ++i) {
      if (Object.hasOwn(parent, i)) visitChild(parent[i]);
    }
    return;
  }
  if (parent instanceof Map) {
    for (const [k, v] of parent) {
      visitChild(k);
      visitChild(v);
    }
    return;
  }
  for (const value of Object.values(parent)) visitChild(value);
}
