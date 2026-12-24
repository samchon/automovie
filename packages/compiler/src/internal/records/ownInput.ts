import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IStore } from "./IStore";
import { ownBinary } from "./ownBinary";

/**
 * Copy an input so that the caller can go on changing its own. A part that is a
 * kept answer is never changed, so it stays the same object. Maps are put in the
 * order of their keys.
 */
export function ownInput(store: IStore, value: unknown): unknown {
  if (value === null || typeof value !== "object" || store.kept.has(value))
    return value;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer)
    return ownBinary(value);
  if (value instanceof Map) {
    const copy: Map<unknown, unknown> = new Map();
    for (const key of [...value.keys()].sort(Plain.comparePlainKeys))
      copy.set(ownInput(store, key), ownInput(store, value.get(key)));
    return copy;
  }
  if (Array.isArray(value)) {
    const copy: unknown[] = new Array(value.length);
    for (let i: number = 0; i < value.length; ++i)
      if (Object.hasOwn(value, i)) copy[i] = ownInput(store, value[i]);
    return copy;
  }
  const copy: Record<string, unknown> = {};
  for (const [name, item] of Object.entries(value))
    copy[name] =
    ownInput(store, item);
  return copy;
}
