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
import { shareLists } from "./shareLists";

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
  previous: IAnswer | null = record.answer,
): IAnswer {
  const { query, answer: before }: IRecord = record;
  // Compare the snapshot. Comparing the raw result first would call an
  // accessor twice whenever this record actually changed.
  const fresh: {
    readonly answer: IAnswer;
    readonly owners: ReadonlyMap<object, number>;
    readonly valueOwners: ReadonlyMap<object, number>;
    readonly immutable?: ReadonlySet<object> | undefined;
  } = query.opaque
    ? ownOpaque(store, answer)
    : ownPlain(store, answer, query, previous);
  if (before && (query.opaque
    ? equalObjects(query, before, fresh.answer)
    : equalValues(before, fresh.answer, query.frozen)))
    return before;
  const spine: Set<object> | null = !query.opaque && query.frozen
    ? new Set()
    : null;
  if (spine) freezePlain(fresh.answer, { spine, immutable: fresh.immutable });
  const value = fresh.answer.value;
  const added = !query.opaque && value !== null && typeof value === "object" && !store.kept.has(value)
    ? value : undefined;
  if (added) keepValue(store, added, fresh.valueOwners);
  let same: boolean = false;
  if (!before && record.digest !== null) {
    // Encode with the same kept root as at eviction. If encoding fails,
    // the old digest and its readers must survive without a new owner.
    try {
      same = record.digest === digestAnswer(store, fresh.answer, query.frozen);
    } catch (error) {
      if (added) store.kept.delete(added);
      throw error;
    }
  }
  record.spine = spine;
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

/** Normalize aliases across both sides, but charge the findings to the answer alone. */
function ownPlain(
  store: IStore,
  answer: IAnswer,
  query: IQuery,
  previous: IAnswer | null,
): {
  readonly answer: IAnswer;
  readonly owners: ReadonlyMap<object, number>;
  readonly valueOwners: ReadonlyMap<object, number>;
  readonly immutable: ReadonlySet<object> | undefined;
} {
  const findings = { ...answer };
  const raw = findings.value;
  findings.value = null;
  // Whoever computes an answer that is neither frozen nor copied may still write into its buffers.
  const lists = (query.frozen || query.key !== undefined) && previous
    ? shareLists(store, previous.value, raw, findings)
    : undefined;
  const value = measureValue(store, raw, {
    detach: query.key !== undefined,
    // Even a non-frozen child can be the value of a frozen parent. Every
    // root admitted to store.kept must already consist of data properties.
    snapshot: true,
    lists: lists?.matches,
    findings,
  });
  const rest = value.findings!;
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
  const owners: Map<object, number> = new Map([...valueOwners, ...rest.owners]);
  const restCharge: number = valueHolder || kept
    ? rest.bytes
    : value.bytes + rest.bytes;
  if (restCharge > 0) owners.set(rest.value as object, restCharge);
  return {
    answer: { ...(rest.value as IAnswer), value: value.value } as IAnswer,
    owners,
    valueOwners,
    immutable: lists?.immutable,
  };
}
