import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { drainExhausted } from "./drainExhausted";
import { dropPlannedRecord } from "./dropPlannedRecord";
import { lendAnswer } from "./lendAnswer";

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
          const remaining: number =
            (request.planUses.get(record) ?? planned) - 1;
          request.planUses.set(record, remaining);
          if (remaining === 0) lastUse = true;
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
    !(request.inFlightEdges?.has(record) ?? false) &&
    record.answer === answer &&
    isExclusiveAnswer(store, record) &&
    (record.query.frozen || isSafeUnfrozenHandoff(answer));

  if (lastUse) {
    request.exhausted?.delete(record);
    if (recordBytes(store, record) > store.capacity) {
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
    : spine
      ? lendAnswer(answer, spine)
      : Plain.copyPlainContent(answer);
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
  for (const owner of record.owners.answer.keys()) {
    const held = store.charges.get(owner);
    if (held !== undefined && held.references > 1) return false;
  }
  return true;
}

/** Bytes that a record holds on its own (input + answer, counting shared owners once). */
function recordBytes(store: IStore, record: IRecord): number {
  const { input, answer } = record.owners;
  let bytes: number = 0;
  for (const owner of answer.keys()) bytes += store.charges.get(owner)?.bytes ?? 0;
  for (const owner of input.keys())
    if (!answer.has(owner)) bytes += store.charges.get(owner)?.bytes ?? 0;
  return bytes;
}
