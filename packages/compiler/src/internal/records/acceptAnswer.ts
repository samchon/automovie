import type { IAnswer } from "./IAnswer";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { equalValues } from "./equalValues";
import { freezePlain } from "./freezePlain";
import { isPlainShape } from "./inputs/isPlainShape";
import { inspectOpaque } from "./inspectOpaque";
import { keepValue } from "./keepValue";
import { measureValue } from "./measureValue";

const ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")?.get;
const SHARED_ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  typeof SharedArrayBuffer !== "undefined"
    ? Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")?.get
    : undefined;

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
  // Compared as it comes, because owning an answer walks and often copies all of it.
  if (before && !query.opaque && equalValues(before, answer)) return before;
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
  const spine: Set<object> | null = !query.opaque && query.frozen
    ? new Set()
    : null;
  if (spine) freezePlain(fresh.answer, { spine });
  record.spine = spine;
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
  if (spine?.size) charged.set(spine, 8 * spine.size);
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
  const measured: number = inspectOpaque(store, answer, (item, known) => {
    const bytes: number | null = known ?? readBufferByteLength(item);
    if (bytes !== null) owners.set(item, bytes);
  });
  owners.set(answer, measured > 8 ? measured : 8);
  return { answer, owners, valueOwners: new Map() };
}

/** Read intrinsic byteLength across realms via ArrayBuffer/SharedArrayBuffer internal slots, ignoring shadowed own properties. */
function readBufferByteLength(item: object): number | null {
  if (isPlainShape(item)) return null;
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
