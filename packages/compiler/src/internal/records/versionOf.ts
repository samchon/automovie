import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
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
export function versionOf(value: unknown, store?: IStore): string {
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
      if (store !== undefined) {
        const kept: IKept | undefined = store.kept.get(value);
        if (kept !== undefined) return kept.version;
        const { bytes } = Plain.encodePlainContent(value, store.handles, {
          get: (item) => partOf(store, item),
        });
        return `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)}`;
      }
      const { bytes } = Plain.encodePlainContent(value);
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

/** What is known of an object within an input. The parts of a kept answer are indexed when it is first met here. */
function partOf(store: IStore, item: object): IKept | IIndexedPart | undefined {
  const kept: IKept | undefined = store.kept.get(item);
  if (kept === undefined) return store.partDigests.get(item);
  indexParts(store, kept);
  return kept;
}

/** Maximum scalar string/bigint length kept inline in a record version before hashing to a bounded canonical digest. */
const MAX_INLINE_SCALAR_KEY: number = 64;
