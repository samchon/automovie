import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAsked } from "./IAsked";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { ownInput } from "./ownInput";

/** Take version and identity of the input of a call. */
export function readInput(
  store: IStore,
  query: IQuery,
  key: IAutoMovieCompilerContentKey<unknown>,
): IAsked {
  const version: string = versionOf(store, key.input);
  return {
    version,
    identity: query.identity ? query.identity(key.input) : version,
    own: () => ({ input: ownInput(store, key.input) }),
  };
}

/**
 * A scalar is its own version. Its type stands before it, so that no two values share one.
 * Any other value has a digest of its content, whether it is a kept answer or not.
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
    case "bigint":
      return `bigint:${value}`;
    case "string":
      return `string:${value}`;
    case "object":
      return `content:${store.kept.get(value)?.digest
        ?? AutoMovieGeometryPicture.digestAutoMovieBytes(Plain.encodePlainContent(value, store.handles, store.kept).bytes)}`;
    case "function":
    case "symbol":
    default:
      throw new TypeError(
        "A compiler value cannot retain a function or symbol",
      );
  }
}
