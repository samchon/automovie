import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IOwnedInput } from "./IOwnedInput";
import type { IStore } from "./IStore";
import { LONG_LIST } from "./LONG_LIST";
import { SMALL_PART } from "./SMALL_PART";
import { includeKept } from "./includeKept";
import { ownBinary } from "./ownBinary";
import { setOwnProperty } from "./setOwnProperty";

/** Shared frozen empty array reused for unfrozen or exotic zero-length arrays. */
const EMPTY_ARRAY: readonly unknown[] = Object.freeze([]);

/**
 * Copy an input so that the caller can go on changing its own, while measuring
 * its byte footprint and buffer owners in the same walk.
 *
 * Kept answers and verified normalized frozen plain subtrees (standard
 * prototype, no accessors, no non-enumerable or symbol keys) are reused
 * directly without allocation. Ordinary mutable plain records and arrays use
 * one single key walk with per-property descriptor/accessor checks instead of
 * allocating bulk descriptor maps. Maps are put in the order of their keys.
 * What several places name is copied and charged once, and a long list by itself, by
 * the rules of `measureValue`.
 */
export function ownInput(store: IStore, value: unknown, projected?: Pick<ReadonlySet<object>, "has">): IOwnedInput {
  const trial = store.activeTrial;
  const owners: Map<object, number> = new Map();
  const objects: Set<object> = new Set();
  /** What was walked, as the record owns it. */
  const walked: Map<object, unknown> = new Map();
  let bytes: number = 0;
  /** How many parts were met whose bytes do not count for the part that names them. */
  let elsewhere: number = 0;
  /** How many parts were walked that are not small, matching `measureValue`'s flat invariant. */
  let large: number = 0;
  let sawAccessor: boolean = false;

  function visit(item: unknown, declared = false): unknown {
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
      ++elsewhere;
      includeKept(item, kept, owners);
      return item;
    }
    const known: unknown = walked.get(item);
    if (known !== undefined) {
      ++elsewhere;
      return known;
    }
    const plain = declared || projected?.has(item) === true;
    const charged = Array.isArray(item) ? store.charges.get(item) : undefined;
    if (charged && (plain || Object.isFrozen(item))) {
      ++elsewhere;
      owners.set(item, charged.bytes);
      return item;
    }
    // Deeply frozen flat plain subtrees already verified by the store hold no
    // accessors, handles, buffers, maps or kept descendants and can be reused in O(1).
    if (!trial && store.immutable.has(item)) {
      const measured: number | undefined = store.verifiedPlain.get(item);
      if (measured !== undefined && measured > 0) {
        if (measured > LONG_LIST && Array.isArray(item)) {
          ++elsewhere;
          owners.set(item, measured);
        } else bytes += measured;
        walked.set(item, item);
        objects.add(item);
        return item;
      }
    }
    const before: number = bytes;
    const outside: number = elsewhere;
    const inner: number = large;
    const immutableKnown: boolean = !trial && store.immutable.has(item);
    const copy: unknown = plain || immutableKnown
      ? ownDeclaration(item)
      : !trial && store.frozenVerified?.has(item)
        ? ownFrozenVerified(item)
        : own(item);
    const size: number = bytes - before;
    const flat: boolean = large === inner && elsewhere === outside;
    // A query may answer with its input or with a part of it. That holds data alone already.
    if (item === value || size > SMALL_PART || elsewhere !== outside) {
      if ((plain || immutableKnown) && flat && size > SMALL_PART && !trial) {
        store.verifiedPlain.set(copy as object, size);
        store.immutable.add(copy as object);
      } else {
        if (plain && !trial) store.immutable.add(copy as object);
        if (!store.verifiedPlain.has(copy as object)) {
          store.verifiedPlain.set(copy as object, 0);
        }
      }
      if (size > SMALL_PART || elsewhere !== outside) ++large;
    }
    if (!plain && (ArrayBuffer.isView(item) || item instanceof ArrayBuffer)) {
      ++elsewhere;
      walked.set(item, copy);
    } else if (
      copy !== EMPTY_ARRAY &&
      (size > SMALL_PART || copy !== item)
    )
      walked.set(item, copy);
    if (
      size > LONG_LIST &&
      Array.isArray(copy) &&
      elsewhere === outside
    ) {
      ++elsewhere;
      owners.set(copy, size);
      bytes = before;
      if ((plain || immutableKnown) && !trial) store.immutable.add(copy);
    }
    return copy;
  }

  // A projected field is already frozen plain data down to its leaves. Still
  // visit each reference to count bytes and track any later overlap with answers.
  function ownDeclaration(item: object): object {
    if (Array.isArray(item)) {
      trial?.debit("operations", item.length);
      trial?.debit("traversed", 8 * item.length);
      for (let i = 0; i < item.length; ++i) {
        const part: unknown = item[i];
        if (typeof part === "number" || typeof part === "boolean" || part === null) {
          bytes += 8;
        } else if (typeof part === "string") {
          bytes += 8 + 2 * part.length;
        } else if (part !== undefined || Object.hasOwn(item, i)) {
          visit(part, true);
        }
      }
    } else {
      const record = item as Readonly<Record<string, unknown>>;
      for (const name in record) {
        if (!Object.hasOwn(record, name)) continue;
        trial?.debit("operations");
        trial?.debit("traversed", 8);
        const part: unknown = record[name];
        if (
          typeof part === "number" ||
          typeof part === "boolean" ||
          part === null ||
          part === undefined
        ) {
          bytes += 8;
        } else if (typeof part === "string") {
          bytes += 8 + 2 * part.length;
        } else {
          visit(part, true);
        }
      }
    }
    objects.add(item);
    return item;
  }

  // Store-frozen Map-free plain subtrees verified by `measureValue` contain only
  // frozen plain records/arrays and binary storage with zero accessors or symbols.
  function ownFrozenVerified(item: object): unknown {
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer || item instanceof Map) {
      return own(item);
    }
    if (Array.isArray(item)) {
      const length: number = item.length;
      let copy: unknown[] | undefined;
      for (let i: number = 0; i < length; ++i) {
        const part: unknown = item[i];
        if (typeof part === "number" || typeof part === "boolean" || part === null) {
          bytes += 8;
          if (copy !== undefined) copy[i] = part;
          continue;
        }
        if (typeof part === "string") {
          bytes += 8 + 2 * part.length;
          if (copy !== undefined) copy[i] = part;
          continue;
        }
        if (part === undefined && !Object.hasOwn(item, i)) continue;
        const next: unknown =
          part !== null && typeof part === "object"
            ? visitFrozenChild(part)
            : visit(part);
        if (copy !== undefined) {
          copy[i] = next;
        } else if (!Object.is(next, part)) {
          copy = materializeArray(item, i);
          copy[i] = next;
        }
      }
      const result: unknown[] = copy ?? item;
      objects.add(result);
      return result;
    }
    const record = item as Readonly<Record<string, unknown>>;
    let copy: Record<string, unknown> | undefined;
    for (const name in record) {
      if (!Object.hasOwn(record, name)) continue;
      const part: unknown = record[name];
      if (
        typeof part === "number" ||
        typeof part === "boolean" ||
        part === null ||
        part === undefined
      ) {
        bytes += 8;
        if (copy !== undefined) setOwnProperty(copy, name, part);
        continue;
      }
      if (typeof part === "string") {
        bytes += 8 + 2 * part.length;
        if (copy !== undefined) setOwnProperty(copy, name, part);
        continue;
      }
      const next: unknown =
        part !== null && typeof part === "object"
          ? visitFrozenChild(part)
          : visit(part);
      if (copy !== undefined) {
        setOwnProperty(copy, name, next);
      } else if (!Object.is(next, part)) {
        copy = {};
        for (const prior in record) {
          if (prior === name) break;
          if (Object.hasOwn(record, prior)) setOwnProperty(copy, prior, record[prior]);
        }
        setOwnProperty(copy, name, next);
      }
    }
    const result: object = copy ?? item;
    objects.add(result);
    return result;
  }

  function visitFrozenChild(item: object): unknown {
    bytes += 8;
    const kept: IKept | undefined = store.kept.get(item);
    if (kept !== undefined) {
      ++elsewhere;
      includeKept(item, kept, owners);
      return item;
    }
    const known: unknown = walked.get(item);
    if (known !== undefined) {
      ++elsewhere;
      return known;
    }
    const charged = Array.isArray(item) ? store.charges.get(item) : undefined;
    if (charged) {
      ++elsewhere;
      owners.set(item, charged.bytes);
      return item;
    }
    if (store.immutable.has(item)) {
      const measured: number | undefined = store.verifiedPlain.get(item);
      if (measured !== undefined && measured > 0) {
        if (measured > LONG_LIST && Array.isArray(item)) {
          ++elsewhere;
          owners.set(item, measured);
        } else bytes += measured;
        walked.set(item, item);
        objects.add(item);
        return item;
      }
    }
    const before: number = bytes;
    const outside: number = elsewhere;
    const inner: number = large;
    const copy: unknown = ownFrozenVerified(item);
    const size: number = bytes - before;
    if (size > SMALL_PART || elsewhere !== outside) {
      if (!store.verifiedPlain.has(copy as object)) store.verifiedPlain.set(copy as object, 0);
      ++large;
    }
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      ++elsewhere;
      walked.set(item, copy);
    } else if (copy !== EMPTY_ARRAY && (size > SMALL_PART || copy !== item)) {
      walked.set(item, copy);
    }
    if (size > LONG_LIST && Array.isArray(copy) && elsewhere === outside && large === inner) {
      ++elsewhere;
      owners.set(copy, size);
      bytes = before;
    }
    return copy;
  }

  function own(item: object): unknown {
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      if (!trial && ArrayBuffer.isView(item) && store.ownedViews?.has(item)) {
        const buffer: ArrayBufferLike = item.buffer;
        const held = store.charges.get(buffer);
        if (held !== undefined) {
          owners.set(buffer, held.bytes);
          objects.add(item);
          return item;
        }
      }
      const copy: unknown = ownBinary(item, store);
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
      for (const key of [...item.keys()].sort(AutoMovieGeometryPlainContentOperations.comparePlainKeys)) {
        trial?.debit("operations", 2);
        trial?.debit("traversed", 16);
        copy.set(visit(key), visit(item.get(key)));
      }
      objects.add(copy);
      return copy;
    }
    if (Array.isArray(item)) {
      const length: number = item.length;
      if (!Object.isFrozen(item)) {
        if (
          length === 0 &&
          Object.getPrototypeOf(item) === Array.prototype &&
          Reflect.ownKeys(item).length === 1
        ) {
          return EMPTY_ARRAY;
        }
        const copy: unknown[] = new Array(length);
        for (let i: number = 0; i < length; ++i) {
          trial?.debit("operations");
          trial?.debit("traversed", 8);
          const descriptor: PropertyDescriptor | undefined =
            Object.getOwnPropertyDescriptor(item, i);
          if (descriptor === undefined) continue;
          let part: unknown;
          if ("value" in descriptor) {
            part = descriptor.value;
          } else {
            sawAccessor = true;
            part = item[i];
          }
          copy[i] = visit(part);
        }
        objects.add(copy);
        return copy;
      }
      if (length === 0) {
        const result: readonly unknown[] =
          Object.getPrototypeOf(item) === Array.prototype &&
          Reflect.ownKeys(item).length === 1
            ? item
            : EMPTY_ARRAY;
        if (result !== EMPTY_ARRAY) objects.add(result);
        return result;
      }
      let reusable: boolean = Object.getPrototypeOf(item) === Array.prototype;
      let copy: unknown[] | undefined = reusable
        ? undefined
        : new Array(length);
      let present: number = 0;
      for (let i: number = 0; i < length; ++i) {
        trial?.debit("operations");
        trial?.debit("traversed", 8);
        const descriptor: PropertyDescriptor | undefined =
          Object.getOwnPropertyDescriptor(item, i);
        if (descriptor === undefined) continue;
        ++present;
        let part: unknown;
        if ("value" in descriptor) {
          if (!descriptor.enumerable) reusable = false;
          part = descriptor.value;
        } else {
          sawAccessor = true;
          reusable = false;
          part = item[i];
        }
        const next: unknown = visit(part);
        if (copy !== undefined) {
          copy[i] = next;
        } else if (!reusable || !Object.is(next, part)) {
          trial?.debit("operations", i);
          trial?.debit("traversed", 8 * i);
          copy = materializeArray(item, i);
          copy[i] = next;
        }
      }
      if (
        copy === undefined &&
        Reflect.ownKeys(item).length !== present + 1
      ) {
        trial?.debit("operations", length);
        trial?.debit("traversed", 8 * length);
        copy = materializeArray(item, length);
      }
      const result: unknown[] = copy ?? item;
      objects.add(result);
      return result;
    }
    const record = item as Readonly<Record<string, unknown>>;
    if (!Object.isFrozen(item)) {
      const copy: Record<string, unknown> = {};
      for (const name in record) {
        if (Object.hasOwn(record, name)) {
          trial?.debit("operations");
          trial?.debit("traversed", 8);
          const descriptor: PropertyDescriptor | undefined =
            Object.getOwnPropertyDescriptor(record, name);
          if (descriptor === undefined) continue;
          let part: unknown;
          if ("value" in descriptor) {
            part = descriptor.value;
          } else {
            sawAccessor = true;
            part = record[name];
          }
          setOwnProperty(copy, name, visit(part));
        }
      }
      objects.add(copy);
      return copy;
    }
    const proto: unknown = Object.getPrototypeOf(item);
    let reusable: boolean = proto === Object.prototype || proto === null;
    let copy: Record<string, unknown> | undefined = reusable ? undefined : {};
    const ownKeys: readonly (string | symbol)[] = Reflect.ownKeys(item);
    for (let i: number = 0; i < ownKeys.length; ++i) {
      trial?.debit("operations");
      trial?.debit("traversed", 8);
      const key: string | symbol = ownKeys[i]!;
      if (typeof key === "symbol") {
        reusable = false;
        if (copy === undefined) copy = materializeObject(record, ownKeys, i, trial);
        continue;
      }
      const descriptor: PropertyDescriptor | undefined =
        Object.getOwnPropertyDescriptor(item, key);
      if (descriptor === undefined) continue;
      if (!descriptor.enumerable) {
        reusable = false;
        if (copy === undefined) copy = materializeObject(record, ownKeys, i, trial);
        continue;
      }
      let part: unknown;
      if ("value" in descriptor) {
        part = descriptor.value;
      } else {
        sawAccessor = true;
        reusable = false;
        part = record[key];
      }
      const next: unknown = visit(part);
      if (copy !== undefined) {
        setOwnProperty(copy, key, next);
      } else if (!reusable || !Object.is(next, part)) {
        copy = materializeObject(record, ownKeys, i, trial);
        setOwnProperty(copy, key, next);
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
    scanned: store.keptIds,
    objects,
    ...(sawAccessor ? { sawAccessor: true } : {}),
  };
}

/** Materialize a clean standard array copy for already-verified prefix indices `0..limit-1`. */
function materializeArray(item: readonly unknown[], limit: number): unknown[] {
  const copy: unknown[] = new Array(item.length);
  for (let i: number = 0; i < limit; ++i)
    if (Object.hasOwn(item, i)) copy[i] = item[i];
  return copy;
}

/** Materialize a clean plain object copy for already-verified enumerable prefix keys `0..limit-1`. */
function materializeObject(
  record: Readonly<Record<string, unknown>>,
  keys: readonly (string | symbol)[],
  limit: number,
  trial: IStore["activeTrial"],
): Record<string, unknown> {
  trial?.debit("operations", limit);
  trial?.debit("traversed", 8 * limit);
  const copy: Record<string, unknown> = {};
  for (let i: number = 0; i < limit; ++i) {
    const key: string | symbol = keys[i]!;
    if (typeof key === "string" && Object.hasOwn(record, key))
      setOwnProperty(copy, key, record[key]);
  }
  return copy;
}
