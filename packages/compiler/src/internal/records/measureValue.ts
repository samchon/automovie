import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { LONG_LIST } from "./LONG_LIST";
import { SMALL_PART } from "./SMALL_PART";
import { ownBinary } from "./ownBinary";

interface IMeasured {
  readonly value: unknown;
  readonly bytes: number;
  readonly owners: ReadonlyMap<object, number>;
}

/**
 * Walk plain data once: refuse what is none, and add up what it holds.
 *
 * A number or a reference counts 8 bytes and a character 2. A buffer counts whole
 * and once. A part that several places name counts once too, beside a reference for
 * each of them, unless it is small. A long list is an owner of its own, so answers that
 * hold the same points are charged for them together and only the first is walked. A part that is a kept answer brings
 * what is known of it. The value comes back as the session keeps it: a view that shows a
 * part of its buffer or a shared one is copied, and a map stands in the order of its
 * keys. A snapshot also strips fields outside the plain data model.
 *
 * @param options.detach Copy whatever somebody could still change. A frozen list or
 *   record is kept as it is where all that it holds is.
 */
export function measureValue(
  store: IStore,
  value: unknown,
  options?: {
    readonly detach?: boolean;
    /** Keep own enumerable fields and indexed slots, with accessors evaluated once. */
    readonly snapshot?: boolean;
    /** Visit after the value with the same object identities and a separate charge. */
    readonly findings?: object;
    /** Exact, unambiguous matches of lists, buffers and whole views in the last value of this unit. */
    readonly lists?: ReadonlyMap<object, object> | undefined;
  },
): IMeasured & { readonly findings?: IMeasured } {
  const detach: boolean = options?.detach === true;
  const snapshot = detach || options?.snapshot === true;
  let owners: Map<object, number> = new Map();
  const active: Set<object> = new Set();
  /** What was walked, as the session keeps it. */
  const walked: Map<object, unknown> = new Map();
  let bytes: number = 0;
  /** How many parts were met whose bytes do not count for the part that names them. */
  let elsewhere: number = 0;
  let depth: number = 0;
  /** Whether the walk is inside a part that holds own data alone all the way down. */
  let verified: boolean = false;

  function visit(item: unknown): unknown {
    bytes += 8;
    if (typeof item !== "object") {
      if (typeof item === "string") bytes += 2 * item.length;
      else if (typeof item === "bigint") bytes += 2 * String(item).length;
      else if (typeof item === "function" || typeof item === "symbol")
        throw new TypeError("A compiler value cannot retain a function or symbol");
      return item;
    }
    if (item === null) return item;
    if (store.handles.has(item))
      throw new Error("A query handle escaped its request");
    const kept: IKept | undefined = store.kept.get(item);
    if (kept) {
      ++elsewhere;
      for (const [owner, size] of kept.owners) owners.set(owner, size);
      return item;
    }
    const known: unknown = walked.get(item);
    if (known !== undefined) {
      ++elsewhere;
      return known;
    }
    const previous: object | undefined = options?.lists?.get(item);
    if (previous) {
      const owner: object = ArrayBuffer.isView(previous) ? previous.buffer : previous;
      const held = store.charges.get(owner);
      if (held) {
        ++elsewhere;
        walked.set(item, previous);
        owners.set(owner, held.bytes);
        // A view that was a whole answer has a charge of its own beside its buffer.
        for (const [other, size] of store.kept.get(previous)?.owners ?? []) owners.set(other, size);
        return previous;
      }
    }
    // A list with a charge of its own holds nothing else that is charged, and was walked when it got it.
    const charged = Array.isArray(item) && (!detach || Object.isFrozen(item))
      ? store.charges.get(item)
      : undefined;
    if (charged) {
      ++elsewhere;
      owners.set(item, charged.bytes);
      return item;
    }
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      ++elsewhere;
      const whole: unknown = visitBinary(item);
      if (whole !== item) walked.set(item, whole);
      return whole;
    }
    // Data that holds itself goes down without an end, so only what lies this deep is noted on the way.
    const deep: boolean = ++depth > 32;
    if (deep) {
      if (active.has(item)) throw new TypeError("Recursive compiler data");
      active.add(item);
    }
    const before: number = bytes;
    const outside: number = elsewhere;
    const within: boolean = verified;
    verified ||= snapshot && store.verifiedPlain.has(item);
    const own: unknown = Array.isArray(item)
      ? visitList(item)
      : item instanceof Map
        ? visitMap(item)
        : visitRecord(item);
    verified = within;
    if (deep) active.delete(item);
    --depth;
    const size: number = bytes - before;
    // A small part that another answer takes over costs less to copy again than to remember.
    if (snapshot && !verified && (size > SMALL_PART || elsewhere !== outside))
      store.verifiedPlain.add(own as object);
    // A corner that two faces hold stays one in a copy, however small it is.
    if (size > SMALL_PART || own !== item) walked.set(item, own);
    if (size > LONG_LIST && Array.isArray(own) && elsewhere === outside) {
      ++elsewhere;
      owners.set(own, size);
      bytes = before;
    }
    return own;
  }

  function count(item: number): number {
    bytes += 8;
    return item;
  }

  function visitBinary(item: ArrayBuffer | ArrayBufferView): unknown {
    const whole: boolean =
      !detach &&
      (!ArrayBuffer.isView(item) ||
        (item.buffer instanceof ArrayBuffer &&
          item.byteLength === item.buffer.byteLength));
    const own: unknown = whole ? item : ownBinary(item);
    const buffer: ArrayBufferLike = ArrayBuffer.isView(own)
      ? own.buffer
      : own as ArrayBuffer;
    owners.set(buffer, buffer.byteLength);
    return own;
  }

  function visitList(item: readonly unknown[]): readonly unknown[] {
    const ordinary: boolean = verified || Object.getPrototypeOf(item) === Array.prototype;
    let own: unknown[] | undefined = copies(item) || (snapshot && !ordinary)
      ? new Array(item.length)
      : undefined;
    const checkDescriptors: boolean = snapshot && own === undefined && !verified;
    let present: number = 0;
    for (let i: number = 0; i < item.length; ++i) {
      // Freezing a getter does not freeze its result. Take that slot
      // once and keep no reference to the caller's accessor.
      if (checkDescriptors && own === undefined) {
        const slot = Object.getOwnPropertyDescriptor(item, i);
        if (!slot) continue;
        ++present;
        if (!slot.enumerable || !("value" in slot)) own = copyPrefix(item, i);
      } else if (snapshot && (!ordinary || i in Array.prototype) && !Object.hasOwn(item, i)) {
        continue;
      }
      const part: unknown = item[i];
      if (part === undefined && !Object.hasOwn(item, i)) continue;
      const next: unknown =
        typeof part === "number" ? count(part) : visit(part);
      if (own !== undefined) {
        own[i] = next;
        continue;
      }
      if (Object.is(next, part)) continue;
      own = copyPrefix(item, i);
      own[i] = next;
    }
    // Only the length and the slots we measured can travel with the list.
    if (checkDescriptors && own === undefined && Reflect.ownKeys(item).length !== present + 1)
      own = copyPrefix(item, item.length);
    return own ?? item;
  }

  /**
   * Whether a list or record is copied before its parts are read. One read of each part tells
   * no accessor from data, so a snapshot copies what somebody could still have made one in.
   * What the store made or verified keeps its identity, and answers that share it stay one.
   */
  function copies(item: object): boolean {
    return (detach || (snapshot && !verified)) && !Object.isFrozen(item);
  }

  // The prefix has only data slots. Neither an inherited slot nor a caller's
  // slice method or array species may take part in making the owned copy.
  function copyPrefix(item: readonly unknown[], end: number): unknown[] {
    const result = new Array<unknown>(item.length);
    for (let i = 0; i < end; ++i)
      if (Object.hasOwn(item, i)) result[i] = item[i];
    return result;
  }

  function visitMap(
    item: ReadonlyMap<unknown, unknown>,
  ): ReadonlyMap<unknown, unknown> {
    const keys: unknown[] = [...item.keys()];
    const own: Map<unknown, unknown> = new Map();
    let same: boolean = !detach;
    for (const [i, key] of keys.slice().sort(Plain.comparePlainKeys).entries()) {
      const part: unknown = item.get(key);
      const next: unknown = visit(part);
      const nextKey: unknown = visit(key);
      same &&=
        Object.is(nextKey, keys[i]) &&
        Object.is(nextKey, key) &&
        Object.is(next, part);
      own.set(nextKey, next);
    }
    return same ? item : own;
  }

  function visitRecord(item: object): object {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype !== null && prototype !== Object.prototype)
      throw new TypeError("Expected plain compiler data");
    let own: Record<string, unknown> | undefined = copies(item)
      ? prototype === null ? Object.create(null) : {}
      : undefined;
    const checkDescriptors: boolean = snapshot && own === undefined && !verified;
    // Names alone, because a pair for each field of each corner of a mesh costs more than its visit.
    const names = Object.keys(item);
    if (checkDescriptors && Reflect.ownKeys(item).length !== names.length)
      own = prototype === null ? Object.create(null) : {};
    for (let index: number = 0; index < names.length; ++index) {
      const name = names[index]!;
      const descriptor =
        checkDescriptors && own === undefined
          ? Object.getOwnPropertyDescriptor(item, name)
          : undefined;
      const part: unknown = (item as Readonly<Record<string, unknown>>)[name];
      const next: unknown = typeof part === "number"
        ? count(part)
        : visit(part);
      if (own === undefined) {
        if (Object.is(next, part) && (!descriptor || "value" in descriptor)) continue;
        // Only earlier data fields are safe to read again. Spreading
        // the input here would invoke the remaining getters twice.
        own = Object.fromEntries(names.slice(0, index).map((key): [string, unknown] => [
          key, (item as Readonly<Record<string, unknown>>)[key],
        ]));
        if (prototype === null) Object.setPrototypeOf(own, null);
      }
      if (name === "__proto__")
        Object.defineProperty(own, name, {
          value: next,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      else own[name] = next;
    }
    return own ?? item;
  }

  const own: unknown = visit(value);
  const result = { value: own, bytes, owners };
  if (options?.findings === undefined) return result;
  // A diagnostic naming something already normalized adds only a reference.
  // Its own allocations must never enter the value lent to a parent.
  owners = new Map();
  bytes = 0;
  const findings = visit(options.findings);
  return { ...result, findings: { value: findings, bytes, owners } };
}
