import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { lendAnswer } from "./lendAnswer";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";
import { workOf } from "./workOf";

/** Frozen empty placeholder installed on released keys so no payload remains reachable. */
const RELEASED_KEY: IRecord["key"] = Object.freeze({ input: undefined });

/**
 * Account for one planned consumer read of `record`, produce the properly
 * isolated answer for `frame`, and immediately release exhausted intermediates
 * whose retention would exceed `store.capacity`.
 *
 * Stays conservative when an archive writer (`store.archive`) is active, when
 * the query/key is unplanned or marked `"retain"`, or when `record` is still
 * executing (`busy`).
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

  const willDropNow: boolean =
    lastUse &&
    (store.bytes > store.capacity || recordBytes(store, record) > store.capacity);
  const handOffExclusive: boolean =
    willDropNow &&
    !frame.edges &&
    !record.query.opaque &&
    store.shared === undefined &&
    store.archive === undefined &&
    record.readers === 0 &&
    !(request.inFlightEdges?.has(record) ?? false) &&
    isExclusiveAnswer(store, record);

  const output: IAnswer =
    frame.edges || record.query.opaque || handOffExclusive
      ? answer
      : record.spine
        ? lendAnswer(answer, record.spine)
        : Plain.copyPlainContent(answer);

  if (lastUse) {
    request.exhausted ??= new Set();
    request.exhausted.add(record);
    drainExhausted(request, willDropNow ? record : undefined);
  }
  return output;
}

/** Release exhausted planned records while total bytes exceed capacity (or for an oversized target). */
function drainExhausted(request: IRequest, oversized: IRecord | undefined): void {
  const { store, exhausted }: IRequest = request;
  if (exhausted === undefined || exhausted.size === 0) return;
  if (store.bytes <= store.capacity && oversized === undefined) return;
  for (const record of [...exhausted]) {
    const isOversized: boolean =
      record === oversized && recordBytes(store, record) > store.capacity;
    if (store.bytes <= store.capacity && !isOversized) break;
    if (record.busy) continue;
    exhausted.delete(record);
    if (record.released) continue;
    dropRecordNow(request, record);
  }
}

/** Drop an exhausted record's payload (and whole record when no dependency edge names it). */
function dropRecordNow(request: IRequest, record: IRecord): void {
  const { store }: IRequest = request;
  if (record.answer && store.observe) {
    request.evicted ??= [];
    request.evicted.push(workOf(record, "evict", request.base.revision));
  }
  const hasEdgeReader: boolean =
    record.readers > 0 || (request.inFlightEdges?.has(record) ?? false);
  if (!hasEdgeReader) {
    releaseRecord(store, record);
    return;
  }
  if (store.capacity === 0) {
    if (record.answer) {
      record.answer = null;
      record.spine = null;
      record.digest = null;
      charge(store, record, "answer", NO_OWNERS);
    }
    record.key = RELEASED_KEY;
    record.inputObjects = undefined;
    charge(store, record, "input", NO_OWNERS);
    return;
  }
  releaseAnswer(store, record, true);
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
