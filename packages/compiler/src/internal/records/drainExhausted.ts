import type { IRequest } from "./IRequest";
import { dropPlannedRecord } from "./dropPlannedRecord";

/**
 * Release exhausted planned records in FIFO order while total charged bytes
 * exceed `store.capacity`. Iterates `request.exhausted` directly without
 * allocating a snapshot copy on each overflow.
 */
export function drainExhausted(request: IRequest): void {
  const { store, exhausted }: IRequest = request;
  if (exhausted === undefined || exhausted.size === 0) return;
  if (store.bytes <= store.capacity) return;
  for (const record of exhausted) {
    if (record.busy) continue;
    exhausted.delete(record);
    if (record.released) continue;
    dropPlannedRecord(request, record);
    if (store.bytes <= store.capacity) break;
  }
}
