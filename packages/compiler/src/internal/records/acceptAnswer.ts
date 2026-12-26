import type { IAnswer } from "./IAnswer";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { equalValues } from "./equalValues";
import { freezePlain } from "./freezePlain";
import { keepValue } from "./keepValue";
import { measureValue } from "./measureValue";

const ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")?.get;
const SHARED_ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  typeof SharedArrayBuffer !== "undefined"
    ? Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")?.get
    : undefined;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const TYPED_ARRAY_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "length")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;

/**
 * Put a new answer into its record. An answer that equals the one before leaves
 * that object and its number, so nobody who read it runs again.
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): backdating equal recomputed values to preserve downstream revision stamps.
 */
export function acceptAnswer(
  store: IStore,
  record: IRecord,
  answer: IAnswer,
): IAnswer {
  const { query, answer: before }: IRecord = record;
  const fresh: {
    readonly answer: IAnswer;
    readonly owners: ReadonlyMap<object, number>;
    readonly valueOwners: ReadonlyMap<object, number>;
  } = query.opaque
    ? ownOpaque(store, answer)
    : ownPlain(store, answer, query.key !== undefined);
  if (before && (query.opaque
    ? equalObjects(query, before, fresh.answer)
    : equalValues(before, fresh.answer)))
    return before;
  record.frozen = !query.opaque && query.frozen
    ? freezePlain(fresh.answer)
    : false;
  if (!query.opaque && fresh.answer.value !== null && typeof fresh.answer.value === "object"
      && !store.kept.has(fresh.answer.value))
    keepValue(store, fresh.answer.value, fresh.valueOwners);
  const same: boolean = !before &&
    record.digest !== null &&
    record.digest === digestAnswer(store, fresh.answer);
  if (!same) ++record.serial;
  record.digest = null;
  record.answer = fresh.answer;
  const charged: Map<object, number> = new Map(fresh.owners);
  if (!charged.has(fresh.answer)) charged.set(fresh.answer, 8);
  charge(store, record, "answer", charged);
  return fresh.answer;
}

/** Two runtime objects cannot be compared here, so only their computation can say that they are equal. */
function equalObjects(query: IQuery, before: IAnswer, after: IAnswer): boolean {
  return query.equals !== undefined && before.value !== null && after.value !== null &&
    equalValues({ ...before, value: null }, { ...after, value: null }) &&
    query.equals(before.value, after.value);
}

function ownOpaque(
  store: IStore,
  answer: IAnswer,
): {
  readonly answer: IAnswer;
  readonly owners: ReadonlyMap<object, number>;
  readonly valueOwners: ReadonlyMap<object, number>;
} {
  const owners: Map<object, number> = new Map();
  const measured: number = inspectOpaque(store, answer, owners);
  owners.set(answer, measured > 8 ? measured : 8);
  return { answer, owners, valueOwners: new Map() };
}

/**
 * Walk an opaque answer once to reject any escaped query handle and account for
 * its reachable byte size (buffers, strings, collections and object slots) so
 * session and shared-store capacities bound opaque records honestly.
 */
function inspectOpaque(
  store: IStore,
  root: unknown,
  owners: Map<object, number>,
): number {
  const seen: Set<object> = new Set();
  const stack: unknown[] = [root];
  let bytes: number = 0;
  while (stack.length > 0) {
    const item: unknown = stack.pop();
    bytes += 8;
    if (typeof item === "string") {
      bytes += 2 * item.length;
      continue;
    }
    if (typeof item === "bigint") {
      bytes += 2 * String(item).length;
      continue;
    }
    if (item === null || (typeof item !== "object" && typeof item !== "function"))
      continue;
    const obj: object = item as object;
    if (store.handles.has(obj))
      throw new Error("A query handle escaped its request");
    if (seen.has(obj)) continue;
    seen.add(obj);
    const kept: IKept | undefined = store.kept.get(obj);
    if (kept !== undefined) {
      for (const [owner, size] of kept.owners) owners.set(owner, size);
      continue;
    }
    const bufferByteLength: number | null = readBufferByteLength(obj);
    if (bufferByteLength !== null) {
      owners.set(obj, bufferByteLength);
    }
    if (item instanceof Map) {
      for (const [k, v] of item) {
        stack.push(k);
        stack.push(v);
      }
    } else if (item instanceof Set) {
      for (const v of item) stack.push(v);
    }
    if (ArrayBuffer.isView(item)) {
      const dataViewBuffer: ArrayBufferLike | null = readDataViewBuffer(item);
      if (dataViewBuffer !== null) {
        stack.push(dataViewBuffer);
      } else {
        const backing: ArrayBufferLike =
          TYPED_ARRAY_BUFFER !== undefined ? TYPED_ARRAY_BUFFER.call(item) : item.buffer;
        stack.push(backing);
        const length: number =
          TYPED_ARRAY_LENGTH !== undefined
            ? TYPED_ARRAY_LENGTH.call(item)
            : (item as { readonly length?: number }).length ?? 0;
        for (const sym of Object.getOwnPropertySymbols(obj)) {
          const desc = Object.getOwnPropertyDescriptor(obj, sym);
          if (desc) pushDescriptor(stack, desc);
        }
        for (const name of Object.getOwnPropertyNames(obj)) {
          const idx: number = Number(name);
          if (Number.isInteger(idx) && idx >= 0 && idx < length && String(idx) === name)
            continue;
          const desc = Object.getOwnPropertyDescriptor(obj, name);
          if (desc) pushDescriptor(stack, desc);
        }
        continue;
      }
    }
    for (const key of Reflect.ownKeys(obj)) {
      if (Array.isArray(obj) && key === "length") continue;
      const desc = Object.getOwnPropertyDescriptor(obj, key);
      if (desc) pushDescriptor(stack, desc);
    }
  }
  return bytes;
}

/** Read intrinsic byteLength across realms via ArrayBuffer/SharedArrayBuffer internal slots, ignoring shadowed own properties. */
function readBufferByteLength(item: object): number | null {
  if (ARRAY_BUFFER_BYTE_LENGTH !== undefined) {
    try {
      return ARRAY_BUFFER_BYTE_LENGTH.call(item);
    } catch {
      // Not an ArrayBuffer internal slot.
    }
  } else if (item instanceof ArrayBuffer) {
    return item.byteLength;
  }
  if (SHARED_ARRAY_BUFFER_BYTE_LENGTH !== undefined) {
    try {
      return SHARED_ARRAY_BUFFER_BYTE_LENGTH.call(item);
    } catch {
      // Not a SharedArrayBuffer internal slot.
    }
  } else if (
    typeof SharedArrayBuffer !== "undefined" &&
    item instanceof SharedArrayBuffer
  ) {
    return item.byteLength;
  }
  return null;
}

/** Read intrinsic backing buffer of a DataView across realms, or null if `item` is a TypedArray. */
function readDataViewBuffer(item: ArrayBufferView): ArrayBufferLike | null {
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      return DATA_VIEW_BUFFER.call(item);
    } catch {
      return null;
    }
  }
  return item instanceof DataView ? item.buffer : null;
}

function pushDescriptor(stack: unknown[], desc: PropertyDescriptor): void {
  if ("value" in desc) stack.push(desc.value);
  if (desc.get !== undefined) stack.push(desc.get);
  if (desc.set !== undefined) stack.push(desc.set);
}

/** Take the value apart from its warnings and errors, because an input is made of the value alone. */
function ownPlain(
  store: IStore,
  answer: IAnswer,
  detach: boolean,
): {
  readonly answer: IAnswer;
  readonly owners: ReadonlyMap<object, number>;
  readonly valueOwners: ReadonlyMap<object, number>;
} {
  const value: ReturnType<typeof measureValue> = measureValue(
    store,
    answer.value,
    detach ? { detach: true } : undefined,
  );
  const rest: ReturnType<typeof measureValue> = measureValue(
    store,
    { ...answer, value: null },
    detach ? { detach: true } : undefined,
  );
  const kept: IKept | undefined = value.value !== null && typeof value.value === "object"
    ? store.kept.get(value.value)
    : undefined;
  // Keep value owners strictly separate from answer-only diagnostic metadata so an
  // invariant parent returning a child's kept value never retains the child's warnings.
  const valueOwners: Map<object, number> = new Map(value.owners);
  const valueHolder: boolean =
    !kept &&
    value.value !== null &&
    typeof value.value === "object" &&
    !valueOwners.has(value.value);
  if (valueHolder) valueOwners.set(value.value as object, value.bytes);
  const owners: Map<object, number> = new Map([
    ...valueOwners,
    ...rest.owners,
  ]);
  const restCharge: number = valueHolder || kept
    ? rest.bytes
    : value.bytes + rest.bytes;
  if (restCharge > 0) owners.set(rest.value as object, restCharge);
  return {
    answer: { ...(rest.value as IAnswer), value: value.value } as IAnswer,
    owners,
    valueOwners,
  };
}
