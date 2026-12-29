import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";
import { workOf } from "./workOf";

/** Frozen empty placeholder installed on released keys so no payload remains reachable. */
const RELEASED_KEY: IRecord["key"] = Object.freeze({ input: undefined });

/**
 * Drop an exhausted planned record's payload immediately (and its whole record
 * when no dependency edge names it).
 */
export function dropPlannedRecord(request: IRequest, record: IRecord): void {
  const { store }: IRequest = request;
  if (record.answer && store.observe) {
    request.evicted ??= [];
    request.evicted.push(workOf(record, "evict", request.base.revision));
  }
  const hasEdgeReader: boolean =
    record.readers > 0 || (request.inFlightEdges?.has(record) ?? false);
  if (!hasEdgeReader) {
    // Its caller can still be executing. Seal the loan before clearing its key.
    if (store.traces.length && !record.edges.length) dependencyOfRecord(store, record);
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
