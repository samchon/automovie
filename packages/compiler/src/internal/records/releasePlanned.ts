import type { IAnswer } from "./IAnswer";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { copyAnswer } from "./copyAnswer";
import { drainExhausted } from "./drainExhausted";
import { dropPlannedRecord } from "./dropPlannedRecord";
import { exceedsCapacity } from "./exceedsCapacity";
import { forgetOwners } from "./forgetOwners";
import { storageOf } from "./storageOf";

/**
 * Account for one planned consumer read of `record`, immediately release
 * exhausted intermediates whose retention would exceed `store.capacity`, and
 * produce the properly isolated answer for `frame`.
 *
 * Raw exclusive handoff is permitted ONLY after `record` has actually been
 * released from `store`, ensuring caller mutation can never corrupt a record
 * that remained cached or poison `store.verifiedPlain`. Stays conservative when
 * an archive writer (`store.archive`) is active, when the query/key is unplanned
 * or marked `"retain"`, or when `record` is still executing (`busy`).
 */
export function releasePlanned(
  request: IRequest,
  frame: IFrame,
  record: IRecord,
  answer: IAnswer,
): IAnswer {
  const { store, plan }: IRequest = request;
  if (store.bytes > store.capacity) forgetOwners(store);
  let lastUse: boolean = false;
  if (plan !== undefined && store.archive === undefined && !record.busy) {
    const spec = plan.queries.get(record.query.name);
    if (spec !== undefined) {
      const override = spec.byInput?.get(record.version);
      if (override !== "retain") {
        const planned: number | "retain" | undefined =
          override ?? spec.defaultUses;
        if (typeof planned === "number") {
          request.planUses ??= new Map();
          const remaining: number = request.planUses.get(record) ?? planned;
          if (remaining === 0) {
            // A late conditional reader disproves the count. Keep this
            // generation until request completion even under pressure.
            request.exhausted?.delete(record);
          } else {
            request.planUses.set(record, remaining - 1);
            lastUse = remaining === 1;
          }
        }
      }
    }
  }

  const spine: ReadonlySet<object> | null = record.spine;
  const canHandOff: boolean =
    lastUse &&
    !frame.edges &&
    !record.query.opaque &&
    store.shared === undefined &&
    store.archive === undefined &&
    record.readers === 0 &&
    record.answer === answer &&
    store.bytes > store.capacity &&
    (record.query.frozen || isSafeUnfrozenHandoff(answer)) &&
    isExclusiveAnswer(store, record);

  if (lastUse) {
    request.exhausted?.delete(record);
    if (exceedsCapacity(store, record)) {
      dropPlannedRecord(request, record);
    } else {
      if (store.bytes > store.capacity) drainExhausted(request);
      if (store.bytes > store.capacity) dropPlannedRecord(request, record);
      else {
        request.exhausted ??= new Set();
        request.exhausted.add(record);
      }
    }
  } else if (
    request.exhausted !== undefined &&
    request.exhausted.size > 0 &&
    store.bytes > store.capacity
  ) {
    drainExhausted(request);
  }

  const handOffExclusive: boolean =
    canHandOff && (record.released || record.answer === null);

  return frame.edges || record.query.opaque || handOffExclusive
    ? answer
    : copyAnswer(store, answer, spine);
}

/** Whether an unfrozen answer holds no plain container that may be cached in `store.verifiedPlain`. */
function isSafeUnfrozenHandoff(answer: IAnswer): boolean {
  if (!answer.success || answer.warnings !== undefined)
    return false;
  const { value }: IAnswer = answer;
  return (
    value === null ||
    typeof value !== "object" ||
    ArrayBuffer.isView(value) ||
    value instanceof ArrayBuffer
  );
}

/** Whether every owner charged to `record.answer` has reference count 1 (exclusive to `record`). */
function isExclusiveAnswer(store: IStore, record: IRecord): boolean {
  for (const [owner] of storageOf(store.charges, record.owners.answer, undefined, undefined, store.activeTrial)) {
    const held = store.charges.get(owner);
    if (held !== undefined && held.references > 1) return false;
  }
  return true;
}

