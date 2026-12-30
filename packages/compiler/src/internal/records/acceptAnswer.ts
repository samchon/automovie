import type { IAnswer } from "./IAnswer";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { equalValues } from "./equalValues";
import { inspectOpaque } from "./inspectOpaque";
import { isMutable } from "./isMutable";
import { keepValue } from "./keepValue";
import { measureValue } from "./measureValue";
import { shareLists } from "./shareLists";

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
  projected?: Pick<ReadonlySet<object>, "has">,
): IAnswer {
  const { query, answer: before }: IRecord = record;
  // A settled answer gives the same values at every read, so an equal one goes before anything
  // of it is walked for the store. Of any other one compare the snapshot. Comparing the raw
  // result first would call an accessor twice whenever this record actually changed.
  if (before && query.settled && !query.opaque && equalValues(before, answer, query.frozen))
    return before;
  const fresh: IFresh = query.opaque
    ? ownOpaque(store, answer, query, projected)
    : ownPlain(store, answer, query, previous);
  if (before && (query.opaque
    ? equalObjects(query, before, fresh.answer)
    : !(query.settled && fresh.isAsBuilt) &&
      equalValues(before, fresh.answer, query.frozen)))
    return before;
  const spine: Set<object> | null = fresh.spine ?? null;
  const value = fresh.answer.value;
  const added = !query.opaque && value !== null && typeof value === "object" && !store.kept.has(value)
    ? value : undefined;
  if (added) keepValue(store, added, fresh.valueOwners);
  const addedOpaque =
    query.opaque &&
    (query.borrowable || query.shareable) &&
    value !== null &&
    typeof value === "object" &&
    !store.kept.has(value) &&
    !store.opaqueKept.has(value) &&
    fresh.valueOwners.size > 0
      ? value
      : undefined;
  if (addedOpaque) store.opaqueKept.set(addedOpaque, fresh.valueOwners);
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
  const { owners }: IFresh = fresh;
  if (!owners.has(fresh.answer)) owners.set(fresh.answer, 8);
  if (spine?.size) owners.set(spine, 8 * spine.size);
  charge(store, record, "answer", owners);
  // Only a settled query promises that the findings also stay unchanged.
  // Keep their charge on the whole answer, never on its value alone.
  if (query.opaque && query.borrowable && query.settled)
    store.opaqueKept.set(fresh.answer, owners);
  return fresh.answer;
}

/** An answer as the session keeps it. */
interface IFresh {
  readonly answer: IAnswer;

  /** What holds its bytes. Made for this answer, so its record goes on with it. */
  readonly owners: Map<object, number>;

  /** The same for its value alone. */
  readonly valueOwners: ReadonlyMap<object, number>;
  readonly spine?: Set<object> | undefined;

  /** Whether the value and the findings are the objects that were built, down to the last part. */
  readonly isAsBuilt: boolean;
}

/** Two runtime objects cannot be compared here, so only their computation can say that they are equal. */
function equalObjects(query: IQuery, before: IAnswer, after: IAnswer): boolean {
  return query.equals !== undefined && before.success && after.success &&
    before.value !== null && after.value !== null &&
    equalValues({ ...before, value: null }, { ...after, value: null }) &&
    query.equals(before.value, after.value);
}

function ownOpaque(store: IStore, answer: IAnswer, query: IQuery, projected?: Pick<ReadonlySet<object>, "has">): IFresh {
  const raw = answer.value;
  if (
    (query.borrowable || query.shareable) &&
    raw !== null &&
    typeof raw === "object"
  ) {
    let valueOwners: ReadonlyMap<object, number> | undefined =
      store.kept.get(raw)?.owners ?? store.opaqueKept.get(raw);
    if (valueOwners !== undefined) {
      // The complete answer already includes the value owners. Copy them only once.
      const whole = store.opaqueKept.get(answer);
      if (whole) return { answer, owners: new Map(whole), valueOwners, isAsBuilt: true };
    }
    // A finding can point back into the value. Charge its slot, but walk the target
    // only once and keep finding-only owners out of the forwarded value.
    const seen = new Set<object>();
    if (valueOwners === undefined) {
      const measured = new Map<object, number>();
      const valueBytes: number = inspectOpaque(store, raw, (item, bytes) => {
        measured.set(item, bytes);
      }, seen, projected);
      if (!measured.has(raw)) measured.set(raw, Math.max(8, valueBytes));
      valueOwners = measured;
    } else seen.add(raw);
    const owners: Map<object, number> = new Map(valueOwners);
    const restBytes: number = inspectOpaque(
      store,
      answer,
      (item, bytes) => {
        owners.set(item, bytes);
      },
      seen,
      projected,
    );
    if (!owners.has(answer)) owners.set(answer, restBytes > 8 ? restBytes : 8);
    return { answer, owners, valueOwners, isAsBuilt: true };
  }
  const owners: Map<object, number> = new Map();
  const measured: number = inspectOpaque(store, answer, (item, bytes) => {
    owners.set(item, bytes);
  }, undefined, projected);
  if (!owners.has(answer)) owners.set(answer, measured > 8 ? measured : 8);
  return { answer, owners, valueOwners: new Map(), isAsBuilt: true };
}

/**
 * Normalize aliases across both sides, but charge the findings to the answer alone. The one walk
 * that measures the answer of a frozen query also freezes it.
 */
function ownPlain(
  store: IStore,
  answer: IAnswer,
  query: IQuery,
  previous: IAnswer | null,
): IFresh {
  const findings = { ...answer };
  const raw = findings.value;
  findings.value = null;
  // Whoever computes an answer that is neither frozen nor copied may still write into its buffers.
  const lists = (query.frozen || query.key !== undefined) && previous
    ? shareLists(store, previous.value, raw, findings)
    : undefined;
  const spine: Set<object> | undefined = query.frozen ? new Set() : undefined;
  const value = measureValue(store, raw, {
    // A computation behind a projected key reads the caller's own objects, and its answer may hold
    // them. A settled one holds nothing that anybody still writes into.
    detach: query.key !== undefined && !query.settled,
    // Even a non-frozen child can be the value of a frozen parent. Every
    // root admitted to store.kept must already consist of data properties.
    snapshot: true,
    settled: query.settled,
    lists,
    findings,
    spine,
  });
  const rest = value.findings!;
  const kept: IKept | undefined = value.value !== null && typeof value.value === "object"
    ? store.kept.get(value.value)
    : undefined;
  // Keep value owners strictly separate from answer-only diagnostic metadata so an
  // invariant parent returning a child's kept value never retains the child's warnings.
  const valueOwners: Map<object, number> = value.owners;
  const valueHolder: boolean =
    !kept &&
    value.value !== null &&
    typeof value.value === "object" &&
    !valueOwners.has(value.value);
  if (valueHolder) valueOwners.set(value.value as object, value.bytes);
  // Only allocate a separate answer-owner map when `value.value` will be newly
  // registered in `store.kept` (which retains `valueOwners` apart from findings).
  const needsOwnMap: boolean =
    !kept && value.value !== null && typeof value.value === "object";
  const owners: Map<object, number> = needsOwnMap
    ? new Map(valueOwners)
    : valueOwners;
  for (const [owner, size] of rest.owners) owners.set(owner, size);
  const restCharge: number = valueHolder || kept
    ? rest.bytes
    : value.bytes + rest.bytes;
  if (restCharge > 0) owners.set(rest.value as object, restCharge);
  const whole = { ...(rest.value as IAnswer), value: value.value } as IAnswer;
  if (spine) {
    Object.freeze(whole);
    const held: object | null = value.value !== null && typeof value.value === "object"
      ? value.value
      : null;
    const changing: boolean = held !== null && (spine.has(held) || isMutable(held));
    if (held && !changing) store.immutable.add(held);
    // The record of the findings goes into the answer, and is no part of it itself.
    if (spine.delete(rest.value as object) || changing) spine.add(whole);
  }
  return {
    answer: whole,
    owners,
    valueOwners,
    spine,
    isAsBuilt: value.value === raw && rest.value === findings,
  };
}
