import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { indexParts } from "./indexParts";

/**
 * Compute the canonical record version string for an input value.
 *
 * A scalar is its own version prefixed by its type so no two values collide.
 * When `store` is supplied, kept answers resolve their cached content version
 * in O(1) without re-encoding.
 */
export function versionOf(
  value: unknown,
  store?: IStore,
  projected?: Pick<ReadonlySet<object>, "has">,
): string {
  store?.activeTrial?.debit("operations");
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
        ? `bigint-digest:${digestVersion(AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, store?.activeTrial).bytes, store)}`
        : `bigint:${text}`;
    }
    case "string":
      return value.length > MAX_INLINE_SCALAR_KEY
        ? `string-digest:${digestVersion(AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, store?.activeTrial).bytes, store)}`
        : `string:${value}`;
    case "object": {
      if (store !== undefined) {
        const kept: IKept | undefined = store.kept.get(value);
        if (kept !== undefined) return kept.version;
        const reuseParts: boolean = !store.activeTrial && store.requests > 0;
        if (reuseParts) {
          const cached = store.activeEncodedParts?.get(value);
          if (cached !== undefined) {
            if (cached.digest !== null) return `content:${cached.digest}`;
            if (cached.bytes !== undefined) return `content:${digestVersion(cached.bytes, store)}`;
          }
        }
        const { bytes, parts } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, store.handles, {
          get: (item) => partOf(store, item) ?? (reuseParts ? store.activeEncodedParts?.get(item) : undefined),
        }, store.activeTrial);
        const digest: string = digestVersion(bytes, store);
        if (reuseParts) {
          let table = store.activeEncodedParts;
          for (let i: number = 0; i < parts.length; ++i) {
            const part = parts[i]!;
            if (projected?.has(part.item) || store.immutable.has(part.item)) {
              if (table === undefined) {
                table = new Map();
                store.activeEncodedParts = table;
              }
              if (!table.has(part.item)) {
                table.set(
                  part.item,
                  part.digest !== null
                    ? { digest: part.digest }
                    : { digest: null, bytes: bytes.slice(part.start, part.end) },
                );
              }
            }
          }
          if (projected?.has(value) || store.immutable.has(value)) {
            if (table === undefined) {
              table = new Map();
              store.activeEncodedParts = table;
            }
            if (!table.has(value)) {
              table.set(
                value,
                bytes.length >= AutoMovieGeometryPlainContentOperations.PLAIN_LARGE
                  ? { digest }
                  : { digest: null, bytes: bytes.slice() },
              );
            }
          }
        }
        return `content:${digest}`;
      }
      const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value);
      return `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)}`;
    }
    case "function":
    case "symbol":
    default:
      throw new TypeError(
        "A compiler value cannot retain a function or symbol",
      );
  }
}

/** Charge the encoded key only where the digest actually reads it. */
function digestVersion(bytes: Uint8Array, store?: IStore): string {
  const trial = store?.activeTrial;
  if (!trial) return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  trial.debit("operations", bytes.length);
  trial.debit("traversed", bytes.length);
  const release = trial.hold(bytes.buffer);
  try {
    return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  } finally {
    release();
  }
}

/** What is known of an object within an input. The parts of a kept answer are indexed when it is first met here. */
function partOf(store: IStore, item: object): IKept | IIndexedPart | undefined {
  store.activeTrial?.debit("operations");
  const kept: IKept | undefined = store.kept.get(item);
  if (kept === undefined) return store.partDigests.get(item);
  indexParts(store, kept);
  return kept;
}

/** Maximum scalar string/bigint length kept inline in a record version before hashing to a bounded canonical digest. */
const MAX_INLINE_SCALAR_KEY: number = 64;
