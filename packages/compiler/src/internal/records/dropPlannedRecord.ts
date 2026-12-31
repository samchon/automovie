import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";
import { workOf } from "./workOf";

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
  if (!record.readers) {
    // Its caller can still be executing. Seal the loan before clearing its key.
    if (store.traces.at(-1)?.complete && !record.edges.length) dependencyOfRecord(store, record);
    // Retired intermediates must not accumulate in the request's trim queues.
    request.planUses?.delete(record);
    request.admitted.delete(record);
    request.loose.delete(record);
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
    // A surviving reader can still revalidate or trace this key. Its
    // final edge release will give up the input together with the record.
    return;
  }
  releaseAnswer(store, record, true);
}
