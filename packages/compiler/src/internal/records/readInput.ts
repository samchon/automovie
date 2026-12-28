import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";
import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAsked } from "./IAsked";
import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { indexParts } from "./indexParts";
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
      const { bytes } = Plain.encodePlainContent(value, store.handles, { get: (item) => partOf(store, item) });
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
