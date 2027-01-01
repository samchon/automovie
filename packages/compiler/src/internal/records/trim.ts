import type { IAutoMovieCompilerExecution } from "../../session";
import { withCleanup } from "../job/withCleanup";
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
  const trial = store.activeTrial;
  const events = withCleanup(trial, () =>
    trimRequest(request, forestsOf, store, base, number, admitted, loose, trial));
  // External observers run after the internal cleanup exemption has ended.
  for (const event of events) store.observe?.(event);
}

function trimRequest(
  request: IRequest,
  forestsOf: (entry: string) => Iterable<IForest>,
  store: IRequest["store"],
  base: IRequest["base"],
  number: number,
  admitted: IRequest["admitted"],
  loose: IRequest["loose"],
  trial: IRequest["store"]["activeTrial"],
): IAutoMovieCompilerExecution[] {
  const events: IAutoMovieCompilerExecution[] = request.evicted ?? [];
  const tell = (record: IRecord): void => {
    if (store.observe) events.push(workOf(record, "evict", base.revision));
  };
  keepBeside(request);
  for (const group of [loose, admitted]) {
    trial?.debit("dependencies", group.size);
    for (const record of group)
      if (!record.released && record.readers === 0 && (!record.answer || record.address === null))
        releaseRecord(store, record);
  }
  if (store.isEdited) {
    store.isEdited = false;
    keepOwned(store, forestsOf, tell);
  }
  // Preserve reverse completion order. Snapshot the older records only if
  // giving up this request's answers did not relieve the pressure.
  let recent: IRecord[] | undefined;
  let releaseRecent: (() => void) | undefined;
  function dropLast(oversized: boolean): void {
    if (store.bytes <= store.capacity) return;
    if (!recent) {
      releaseRecent = trial?.reserve(8 * admitted.size);
      trial?.debit("operations", admitted.size);
      trial?.debit("traversed", 8 * admitted.size);
      recent = [...admitted];
    }
    function drop(records: readonly IRecord[]): void {
      for (let i = records.length - 1; i >= 0 && store.bytes > store.capacity; --i) {
        trial?.debit("dependencies");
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
      for (const record of store.records.values()) {
        trial?.debit("dependencies");
        if (!admitted.has(record) && record.answer) older.push(record);
      }
      trial?.debit("operations", older.length);
      trial?.debit("traversed", 8 * older.length);
      const release = trial?.reserve(8 * older.length);
      try {
        drop(older);
      } finally {
        release?.();
      }
    }
  }
  try {
    dropLast(true);
    if (store.bytes > store.capacity)
      keepReached(store, ({ used }) => used === number, tell);
    dropLast(false);
  } finally {
    releaseRecent?.();
  }
  return events;
}

