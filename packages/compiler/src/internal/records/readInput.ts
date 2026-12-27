import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";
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

/** Maximum scalar string/bigint length kept inline in a record version before hashing to a bounded canonical digest. */
const MAX_INLINE_SCALAR_KEY: number = 64;

/** Minimum encoded byte size at which `Plain.encodePlainContent` replaces a nested object with its digest. */
const PLAIN_LARGE_BYTES: number = 1024;

/** Encoded size of one digested-part reference: a tag of 1 byte, a length of 2 and the 71 letters of the digest. */
const MIN_DIGESTED_BYTES: number = 74;

/** Minimum raw byte length for a typed array or ArrayBuffer to potentially reach `PLAIN_LARGE_BYTES`. */
const MIN_LARGE_BUFFER_BYTES: number = 960;

const NULL_DIGEST: { readonly digest: null } = { digest: null };

/** Index large parts only when a retained value is used inside another input. */
function partDigestLookup(store: IStore): {
  get(item: object): { readonly digest: string | null } | undefined;
} {
  const parts: IStore["partDigests"] = store.partDigests;
  const lookup = {
    get(item: object): { readonly digest: string | null } | undefined {
      const kept: IKept | undefined = store.kept.get(item);
      if (kept !== undefined) {
        const digest: string | null = kept.digest;
        if (digest !== null) return { digest };
        if (kept.parts === undefined) {
          const recorded = new Set<object>();
          if (ownedBytesOf(kept) >= MIN_DIGESTED_BYTES)
            indexChildren(item, store, recorded, lookup);
          kept.parts = recorded;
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
 * Give each root one reference to each digest it uses. A shared inline
 * container still needs its descendants, even if another root indexed it.
 */
function indexChildren(
  parent: object,
  store: IStore,
  recorded: Set<object>,
  lookup: { get(item: object): { readonly digest: string | null } | undefined },
): void {
  const visitChild = (child: unknown): void => {
    if (child === null || typeof child !== "object") return;
    if (store.kept.has(child) || recorded.has(child)) return;
    const existing = store.partDigests.get(child);
    if (existing !== undefined) {
      ++existing.references;
      recorded.add(child);
      if (existing.digest === null)
        indexChildren(child, store, recorded, lookup);
      return;
    }
    const binary = ArrayBuffer.isView(child) || child instanceof ArrayBuffer;
    if (binary && child.byteLength < MIN_LARGE_BUFFER_BYTES) return;
    const { bytes } = Plain.encodePlainContent(child, undefined, lookup);
    if (
      bytes.length < MIN_DIGESTED_BYTES ||
      (binary &&
      bytes.length < PLAIN_LARGE_BYTES)
    )
      return;
    const digest: string | null = bytes.length >= PLAIN_LARGE_BYTES
      ? AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)
      : null;
    store.partDigests.set(child, { digest, references: 1 });
    recorded.add(child);
    if (digest === null) indexChildren(child, store, recorded, lookup);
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
