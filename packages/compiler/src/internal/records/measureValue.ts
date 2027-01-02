import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { LONG_LIST } from "./LONG_LIST";
import { SMALL_PART } from "./SMALL_PART";
import { equalBinaries } from "./equalBinaries";
import { freezePlain } from "./freezePlain";
import { includeKept } from "./includeKept";
import { inheritsSlots } from "./inheritsSlots";
import { bufferByteLength } from "./inputs/bufferByteLength";
import { readView } from "./inputs/readView";
import { isMutable } from "./isMutable";
import { ownBinary } from "./ownBinary";
import { setOwnProperty } from "./setOwnProperty";

interface IMeasured {
  readonly value: unknown;
  readonly bytes: number;

  /** Made for this walk alone, so the caller may go on with it. */
  readonly owners: Map<object, number>;

  /** Mutable-leading spine of `value` alone when frozen (`null` if pure immutable). */
  readonly valueSpine?: ReadonlySet<object> | null;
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
    /**
     * Whoever built the value promises that nobody writes into it and that each of its fields gives the
     * same value at every read. A snapshot then keeps it as it was built, with the fields it computes.
     */
    readonly settled?: boolean;
    /** Visit after the value with the same object identities and a separate charge. */
    readonly findings?: object;
    /** Exact, unambiguous matches of lists, buffers and whole views in the last value of this unit. */
    readonly lists?: ReadonlyMap<object, object> | undefined;
    /**
     * Freeze every list and record on the way, and collect here those that lead to a buffer or a
     * map. Everything else can be lent as it is, since nothing in it can change. Takes a snapshot.
     */
    readonly spine?: Set<object> | undefined;
  },
): IMeasured & { readonly findings?: IMeasured } {
  const detach: boolean = options?.detach === true;
  const trial = store.activeTrial;
  const snapshot = detach || options?.snapshot === true || options?.spine !== undefined;
  let owners: Map<object, number> = new Map();
  const active: Set<object> = new Set();
  /** What was walked, as the session keeps it. */
  const walked: Map<object, unknown> = new Map();
  let backings: Map<ArrayBuffer, ArrayBuffer> | undefined;
  let bytes: number = 0;
  /** How many parts were met whose bytes do not count for the part that names them. */
  let elsewhere: number = 0;
  let depth: number = 0;
  const settled: boolean = options?.settled === true;
  // Plain records can be frozen. Maps and binary storage stay writable
  // even when frozen, and an unsettled provider may keep another alias.
  const copyMutable: boolean = detach || (snapshot && !settled);
  /** Whether the walk is inside a part that is kept as it stands, all the way down. */
  let verified: boolean = settled;
  /** Whether an empty slot of an ordinary list could read something. Asked once, at the first list. */
  let inherits: boolean | undefined;
  const spine: Set<object> | undefined = options?.spine;
  /** How many parts were walked that are not small. */
  let large: number = 0;
  /** How many parts were met that can still change, such as a buffer. */
  let mutable: number = 0;
  /** How many Maps were met in the current subtree (Maps stay writable even when parents are frozen). */
  let maps: number = 0;

  /** Take a part whose content was walked before. A kept answer can come from a query that froze nothing. */
  function settle(item: object, kept?: IKept): void {
    if (!spine || store.immutable.has(item)) return;
    if (kept !== undefined && kept.spine !== undefined) {
      if (kept.spine === null) {
        store.immutable.add(item);
        return;
      }
      ++mutable;
      for (const node of kept.spine) spine.add(node);
      return;
    }
    if (spine.has(item)) {
      ++mutable;
      return;
    }
    if (kept !== undefined) {
      const ownedSpine: Set<object> = new Set();
      if (freezePlain(item, { spine: ownedSpine })) {
        kept.spine = null;
        store.immutable.add(item);
      } else {
        kept.spine = ownedSpine;
        ++mutable;
        for (const node of ownedSpine) spine.add(node);
      }
      return;
    }
    if (!freezePlain(item, { spine })) ++mutable;
    else store.immutable.add(item);
  }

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
      includeKept(item, kept, owners);
      settle(item, kept);
      return item;
    }
    const known: unknown = walked.get(item);
    if (known !== undefined) {
      ++elsewhere;
      if (spine && (spine.has(known as object) || isMutable(known as object))) ++mutable;
      return known;
    }
    const previous: object | undefined = options?.lists?.get(item);
    if (previous) {
      const owner: object = ArrayBuffer.isView(previous) ? previous.buffer : previous;
      const held = store.charges.get(owner);
      if (held) {
        ++elsewhere;
        walked.set(item, previous);
        // A view that was a whole answer has a charge of its own, which holds its buffer.
        const prior = store.kept.get(previous);
        if (prior) includeKept(previous, prior, owners);
        else owners.set(owner, held.bytes);
        // A matched list holds numbers alone and is frozen.
        if (isMutable(previous)) ++mutable;
        return previous;
      }
    }
    // A list with a charge of its own holds nothing else that is charged, and was walked when it got it.
    const charged = Array.isArray(item) ? store.charges.get(item) : undefined;
    if (charged && (!detach || Object.isFrozen(item))) {
      ++elsewhere;
      owners.set(item, charged.bytes);
      settle(item);
      return item;
    }
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      ++elsewhere;
      ++mutable;
      const whole: unknown = visitBinary(item);
      if (whole !== item) walked.set(item, whole);
      return whole;
    }
    const measured: number | undefined = snapshot ? store.verifiedPlain.get(item) : undefined;
    // Its bytes are the same wherever it stands. A copy or the first freezing still has to go through it.
    if (measured && !detach && (!spine || store.immutable.has(item))) {
      ++large;
      if (measured > LONG_LIST && Array.isArray(item)) {
        ++elsewhere;
        owners.set(item, measured);
      } else bytes += measured;
      walked.set(item, item);
      return item;
    }
    // Data that holds itself goes down without an end, so only what lies this deep is noted on the way.
    const deep: boolean = ++depth > 32;
    if (deep) {
      if (active.has(item)) throw new TypeError("Recursive compiler data");
      active.add(item);
    }
    const before: number = bytes;
    const outside: number = elsewhere;
    const changing: number = mutable;
    const inner: number = large;
    const innerMaps: number = maps;
    const within: boolean = verified;
    verified ||= measured !== undefined || (snapshot && !detach && store.partDigests.has(item));
    const own: unknown = Array.isArray(item)
      ? visitList(item)
      : item instanceof Map
        ? visitMap(item)
        : visitRecord(item);
    if (own instanceof Map) {
      ++mutable;
      ++maps;
    } else if (spine) {
      // A snapshot copies what is not frozen, unless the store verified it before.
      if (own !== item || (verified && !Object.isFrozen(own))) Object.freeze(own);
      if (mutable !== changing) spine.add(own as object);
    }
    verified = within;
    if (deep) active.delete(item);
    --depth;
    const size: number = bytes - before;
    if (
      spine &&
      !(own instanceof Map) &&
      maps === innerMaps &&
      settled &&
      !detach &&
      (size > SMALL_PART || item === value) &&
      Object.isFrozen(own)
    ) {
      store.frozenVerified?.add(own as object);
    }
    // A small part that another answer takes over costs less to copy again than to remember.
    const flat: boolean = large === inner && elsewhere === outside;
    if (snapshot && (size > SMALL_PART || elsewhere !== outside)) {
      // What lies in a part that the store verified was noted with it. A promise was not noted yet.
      const noted: number = flat ? size : 0;
      if ((flat || !verified || settled) && measured !== noted)
        store.verifiedPlain.set(own as object, noted);
      if (spine && mutable === changing) store.immutable.add(own as object);
      ++large;
    }
    // A corner that two faces hold stays one in a copy, however small it is.
    if (size > SMALL_PART || own !== item) walked.set(item, own);
    if (size > LONG_LIST && Array.isArray(own) && elsewhere === outside) {
      ++elsewhere;
      owners.set(own, size);
      bytes = before;
      // Whoever takes this list over does not walk it.
      if (spine && mutable === changing) store.immutable.add(own);
    }
    return own;
  }

  function count(item: number): number {
    bytes += 8;
    return item;
  }

  function visitBinary(item: ArrayBuffer | ArrayBufferView): unknown {
    // A named child of a retained plain value is already a session snapshot.
    // A different view of the same buffer is not the same child.
    const whole: boolean =
      (!copyMutable || (!detach && store.partDigests.has(item))) &&
      (!ArrayBuffer.isView(item) ||
        (item.buffer instanceof ArrayBuffer &&
          item.byteLength === item.buffer.byteLength));
    const own: unknown = whole ? item : !detach && spine && ArrayBuffer.isView(item)
      ? snapshotView(item)
      : ownBinary(item, store);
    if (settled && whole && spine !== undefined && ArrayBuffer.isView(own) && !store.ownedViews?.has(own)) {
      if (Object.isExtensible(own)) Object.preventExtensions(own);
      (store.ownedViews ??= new WeakSet()).add(own);
    }
    const buffer: ArrayBufferLike = ArrayBuffer.isView(own)
      ? own.buffer
      : own as ArrayBuffer;
    owners.set(buffer, buffer.byteLength);
    return own;
  }

  // Two complete views produced together may use one private backing.
  // A preceding float copy can have normalized NaN bits, and a getter
  // between the views can have written to the source. Check the bytes
  // before reusing them and never normalize a sibling's storage in place.
  function snapshotView(item: ArrayBufferView): unknown {
    const { buffer, byteLength, byteOffset, brand } = readView(item);
    if (!(buffer instanceof ArrayBuffer) || byteOffset !== 0 || !byteLength ||
        bufferByteLength(buffer, "ordinary") !== byteLength)
      return ownBinary(item, store);
    const previous = backings?.get(buffer);
    if (previous) {
      const kind = AutoMovieGeometryPlainContentOperations.PLAIN_BUFFERS.get(brand);
      if (kind && !kind.settle && equalBinaries(new Uint8Array(previous), new Uint8Array(buffer), trial?.debit.bind(trial))) {
        const view = kind.create(previous);
        if (ArrayBuffer.isView(view) && Object.getPrototypeOf(view) === Object.getPrototypeOf(item)) {
          Object.preventExtensions(view);
          (store.ownedViews ??= new WeakSet()).add(view);
          return view;
        }
      }
    }
    const copy = ownBinary(item, store);
    if (ArrayBuffer.isView(copy) && copy.buffer instanceof ArrayBuffer)
      (backings ??= new Map()).set(buffer, copy.buffer);
    return copy;
  }

  function visitList(item: readonly unknown[]): readonly unknown[] {
    const ordinary: boolean = verified || Object.getPrototypeOf(item) === Array.prototype;
    let own: unknown[] | undefined = copies(item) || (snapshot && !ordinary)
      ? new Array(item.length)
      : undefined;
    const checkDescriptors: boolean = snapshot && own === undefined && !verified;
    // A number in a slot is then one of the list itself, and needs no more than its place.
    const direct: boolean = ordinary && !checkDescriptors && !(inherits ??= inheritsSlots());
    let present: number = 0;
    let numbers: number = 0;
    for (let i: number = 0; i < item.length; ++i) {
      trial?.debit("operations");
      trial?.debit("traversed", 8);
      if (direct) {
        const part: unknown = item[i];
        if (typeof part === "number") {
          ++numbers;
          if (own !== undefined) own[i] = part;
          continue;
        }
        if (part === undefined && !Object.hasOwn(item, i)) continue;
        const next: unknown = visit(part);
        if (own === undefined && Object.is(next, part)) continue;
        (own ??= copyPrefix(item, i))[i] = next;
        continue;
      }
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
    bytes += 8 * numbers;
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
    trial?.debit("operations", end);
    trial?.debit("traversed", 8 * end);
    const result = new Array<unknown>(item.length);
    for (let i = 0; i < end; ++i)
      if (Object.hasOwn(item, i)) result[i] = item[i];
    return result;
  }

  function visitMap(
    item: ReadonlyMap<unknown, unknown>,
  ): ReadonlyMap<unknown, unknown> {
    const copy = copyMutable && (detach || !store.partDigests.has(item));
    if (item.size === 0) return copy ? new Map() : item;
    const keys: unknown[] = [...item.keys()];
    const sorted: unknown[] = copy
      ? keys.sort(AutoMovieGeometryPlainContentOperations.comparePlainKeys)
      : keys.slice().sort(AutoMovieGeometryPlainContentOperations.comparePlainKeys);
    const own: Map<unknown, unknown> = new Map();
    let same: boolean = !copy;
    for (let i: number = 0; i < sorted.length; ++i) {
      trial?.debit("operations", 2);
      trial?.debit("traversed", 16);
      const key: unknown = sorted[i];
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
    if (!checkDescriptors && own === undefined) {
      const record = item as Readonly<Record<string, unknown>>;
      let index: number = 0;
      for (const name in record) {
        if (!Object.hasOwn(record, name)) continue;
        trial?.debit("operations");
        trial?.debit("traversed", 8);
        const part: unknown = record[name];
        let next: unknown;
        if (
          typeof part === "number" ||
          typeof part === "boolean" ||
          part === null ||
          part === undefined
        ) {
          bytes += 8;
          next = part;
        } else if (typeof part === "string") {
          bytes += 8 + 2 * part.length;
          next = part;
        } else {
          next = visit(part);
        }
        if (own === undefined) {
          if (Object.is(next, part)) {
            ++index;
            continue;
          }
          trial?.debit("operations", index);
          trial?.debit("traversed", 8 * index);
          const copy: Record<string, unknown> =
            prototype === null ? (Object.create(null) as Record<string, unknown>) : {};
          for (const prior in record) {
            if (prior === name) break;
            if (Object.hasOwn(record, prior)) setOwnProperty(copy, prior, record[prior]);
          }
          own = copy;
        }
        setOwnProperty(own, name, next);
        ++index;
      }
      return own ?? item;
    }
    // Names alone, because a pair for each field of each corner of a mesh costs more than its visit.
    const names = checkDescriptors ? Reflect.ownKeys(item) : Object.keys(item);
    for (let index: number = 0; index < names.length; ++index) {
      trial?.debit("operations");
      trial?.debit("traversed", 8);
      const name = names[index]!;
      const descriptor = checkDescriptors && typeof name === "string"
        ? Object.getOwnPropertyDescriptor(item, name)
        : undefined;
      const visible = typeof name === "string" && (!checkDescriptors || descriptor?.enumerable === true);
      const part: unknown = visible ? (item as Readonly<Record<string, unknown>>)[name] : undefined;
      const next: unknown = !visible ? undefined : typeof part === "number" ? count(part) : visit(part);
      if (own === undefined) {
        if (visible && Object.is(next, part) && (!descriptor || "value" in descriptor)) continue;
        // Only earlier data fields are safe to read again. Spreading
        // the input here would invoke the remaining getters twice.
        trial?.debit("operations", index);
        trial?.debit("traversed", 8 * index);
        const copy: Record<string, unknown> =
          prototype === null ? (Object.create(null) as Record<string, unknown>) : {};
        for (let j: number = 0; j < index; ++j) {
          const prior = names[j]!;
          if (typeof prior !== "string") continue;
          const priorValue: unknown = (item as Readonly<Record<string, unknown>>)[prior];
          setOwnProperty(copy, prior, priorValue);
        }
        own = copy;
      }
      if (visible) setOwnProperty(own, name, next);
    }
    return own ?? item;
  }

  const own: unknown = visit(value);
  const valueSpine: ReadonlySet<object> | null | undefined =
    spine === undefined ? undefined : mutable > 0 ? new Set(spine) : null;
  const result: IMeasured = {
    value: own,
    bytes,
    owners,
    ...(valueSpine !== undefined && { valueSpine }),
  };
  if (options?.findings === undefined) return result;
  // A diagnostic naming something already normalized adds only a reference.
  // Its own allocations must never enter the value lent to a parent.
  backings = undefined;
  owners = new Map();
  bytes = 0;
  const findings = visit(options.findings);
  return { ...result, findings: { value: findings, bytes, owners } };
}
