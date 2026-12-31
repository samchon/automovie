import type { IAutoMovieCompilerExecution } from "../../session";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { exceedsCapacity } from "./exceedsCapacity";
import type { IForest } from "./inputs/IForest";
import { keepBeside } from "./keepBeside";
import { keepOwned } from "./keepOwned";
import { keepReached } from "./keepReached";
import { releaseAnswer } from "./releaseAnswer";
import { releaseHint } from "./releaseHint";
import { releaseRecord } from "./releaseRecord";
import { workOf } from "./workOf";

/**
 * Give up after a request what nobody owns any more. Planned last uses may have gone already.
 *
 * The first request behind an edit gives up what belonged to declarations that are gone. Where the answers
 * still take more than the capacity, those go that do not fit alone, and then those that this request did not ask
 * for. If its own do not fit either, the last made go first, because they were made from the earlier ones.
 *
 * @param forestsOf The declarations of an entry that can still be asked.
 */
export function trim(
  request: IRequest,
  forestsOf: (entry: string) => Iterable<IForest>,
): void {
  const { store, base, number, admitted, loose }: IRequest = request;
  const events: IAutoMovieCompilerExecution[] = request.evicted ?? [];
  const tell = (record: IRecord): void => {
    if (store.observe) events.push(workOf(record, "evict", base.revision));
  };
  keepBeside(request);
  for (const group of [loose, admitted])
    for (const record of group)
      if (!record.released && record.readers === 0 && (!record.answer || record.address === null))
        releaseRecord(store, record);
  if (store.isEdited) {
    store.isEdited = false;
    keepOwned(store, forestsOf, tell);
  }
  // Preserve reverse completion order. Snapshot the older records only if
  // giving up this request's answers did not relieve the pressure.
  let recent: IRecord[] | undefined;
  function dropLast(oversized: boolean): void {
    if (store.bytes <= store.capacity) return;
    recent ??= [...admitted];
    function drop(records: readonly IRecord[]): void {
      for (let i = records.length - 1; i >= 0 && store.bytes > store.capacity; --i) {
        const record = records[i]!;
        if (!record.answer) continue;
        if (record.hint) {
          releaseHint(store, record);
          if (store.bytes <= store.capacity) break;
        }
        if (oversized && !exceedsCapacity(store, record)) continue;
        tell(record);
        releaseAnswer(store, record);
        if (record.readers === 0) releaseRecord(store, record);
      }
    }
    drop(recent);
    if (store.bytes > store.capacity) {
      const older: IRecord[] = [];
      for (const record of store.records.values())
        if (!admitted.has(record)) older.push(record);
      drop(older);
    }
  }
  dropLast(true);
  if (store.bytes > store.capacity)
    keepReached(store, ({ used }) => used === number, tell);
  dropLast(false);
  // Everything is given up before an observer can end the request by throwing.
  for (const event of events) store.observe?.(event);
}

