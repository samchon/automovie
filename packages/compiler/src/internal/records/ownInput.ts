import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IOwnedInput } from "./IOwnedInput";
import type { IStore } from "./IStore";
import { ownBinary } from "./ownBinary";

/**
 * Copy an input so that the caller can go on changing its own, while measuring
 * its byte footprint and buffer owners in the same walk.
 *
 * Kept answers and verified normalized frozen plain subtrees (standard
 * prototype, no accessors, no non-enumerable or symbol keys) are reused
 * directly without allocation. Maps are put in the order of their keys.
 */
export function ownInput(store: IStore, value: unknown): IOwnedInput {
  const owners: Map<object, number> = new Map();
  const objects: Set<object> = new Set();
  let bytes: number = 0;
  let sawAccessor: boolean = false;

  function visit(item: unknown): unknown {
    bytes += 8;
    if (typeof item === "string") {
      bytes += 2 * item.length;
      return item;
    }
    if (typeof item === "bigint") {
      bytes += 2 * String(item).length;
      return item;
    }
    if (item === null || typeof item !== "object") return item;
    const kept: IKept | undefined = store.kept.get(item);
    if (kept !== undefined) {
      for (const [owner, size] of kept.owners) owners.set(owner, size);
      return item;
    }
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      const copy: unknown = ownBinary(item);
      const buffer: ArrayBufferLike | undefined = ArrayBuffer.isView(copy)
        ? copy.buffer
        : copy instanceof ArrayBuffer
          ? copy
          : undefined;
      if (buffer !== undefined) owners.set(buffer, buffer.byteLength);
      if (copy !== null && typeof copy === "object") objects.add(copy);
      return copy;
    }
    if (item instanceof Map) {
      const copy: Map<unknown, unknown> = new Map();
      for (const key of [...item.keys()].sort(Plain.comparePlainKeys))
        copy.set(visit(key), visit(item.get(key)));
      objects.add(copy);
      return copy;
    }
    if (Array.isArray(item)) {
      const check = inspectFrozenArray(item);
      if (check.hasAccessor) sawAccessor = true;
      const reusable: boolean = check.reusable;
      let copy: unknown[] | undefined = reusable
        ? undefined
        : new Array(item.length);
      for (let i: number = 0; i < item.length; ++i) {
        if (!Object.hasOwn(item, i)) continue;
        const part: unknown = item[i];
        const next: unknown = visit(part);
        if (copy !== undefined) copy[i] = next;
        else if (!Object.is(next, part)) {
          copy = item.slice();
          copy[i] = next;
        }
      }
      const result: unknown[] = copy ?? item;
      objects.add(result);
      return result;
    }
    const check = inspectFrozenObject(item);
    if (check.hasAccessor) sawAccessor = true;
    const reusable: boolean = check.reusable;
    let copy: Record<string, unknown> | undefined = reusable ? undefined : {};
    for (const [name, part] of Object.entries(item)) {
      const next: unknown = visit(part);
      if (copy !== undefined) {
        if (name === "__proto__")
          Object.defineProperty(copy, name, {
            value: next,
            enumerable: true,
            writable: true,
            configurable: true,
          });
        else copy[name] = next;
      } else if (!Object.is(next, part)) {
        copy = { ...item };
        if (name === "__proto__")
          Object.defineProperty(copy, name, {
            value: next,
            enumerable: true,
            writable: true,
            configurable: true,
          });
        else copy[name] = next;
      }
    }
    const result: object = copy ?? item;
    objects.add(result);
    return result;
  }

  const input: unknown = visit(value);
  return {
    key: { input },
    bytes,
    owners,
    objects,
    ...(sawAccessor ? { sawAccessor: true } : {}),
  };
}

/** Inspect whether an array is a normalized reusable frozen array and whether it has any accessor. */
function inspectFrozenArray(item: readonly unknown[]): {
  readonly reusable: boolean;
  readonly hasAccessor: boolean;
} {
  const frozen: boolean = Object.isFrozen(item);
  let reusable: boolean =
    frozen &&
    Object.getPrototypeOf(item) === Array.prototype &&
    Object.getOwnPropertySymbols(item).length === 0;
  let hasAccessor: boolean = false;
  const descriptors = Object.getOwnPropertyDescriptors(item);
  for (const key of Object.keys(descriptors)) {
    if (key === "length") continue;
    const descriptor = descriptors[key]!;
    if (!("value" in descriptor)) {
      hasAccessor = true;
      reusable = false;
      continue;
    }
    if (!reusable) continue;
    const index: number = Number(key);
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= item.length ||
      String(index) !== key ||
      !descriptor.enumerable
    )
      reusable = false;
  }
  return { reusable, hasAccessor };
}

/** Inspect whether an object is a normalized reusable frozen plain object and whether it has any accessor. */
function inspectFrozenObject(item: object): {
  readonly reusable: boolean;
  readonly hasAccessor: boolean;
} {
  const proto: unknown = Object.getPrototypeOf(item);
  let reusable: boolean =
    Object.isFrozen(item) &&
    (proto === Object.prototype || proto === null) &&
    Object.getOwnPropertySymbols(item).length === 0;
  let hasAccessor: boolean = false;
  const descriptors = Object.getOwnPropertyDescriptors(item);
  for (const key of Object.keys(descriptors)) {
    const descriptor = descriptors[key]!;
    if (!("value" in descriptor)) {
      hasAccessor = true;
      reusable = false;
      continue;
    }
    if (!descriptor.enumerable) reusable = false;
  }
  return { reusable, hasAccessor };
}
