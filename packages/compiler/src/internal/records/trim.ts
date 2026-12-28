import type { IAutoMovieCompilerExecution } from "../../session";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";
import { keepBeside } from "./keepBeside";
import { keepOwned } from "./keepOwned";
import { keepReached } from "./keepReached";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";
import { workOf } from "./workOf";

/**
 * Give up after a request what nobody owns any more. During a request nothing goes.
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
  const events: IAutoMovieCompilerExecution[] = request.evicted
    ? [...request.evicted]
    : [];
  const tell = (record: IRecord): void => {
    if (store.observe) events.push(workOf(record, "evict", base.revision));
  };
  keepBeside(request);
  for (const record of [...loose, ...admitted])
    if (!record.released && record.readers === 0 && (!record.answer ||
      record.address === null))
      releaseRecord(store, record);
  if (store.isEdited) {
    store.isEdited = false;
    keepOwned(store, forestsOf, tell);
  }
  const dropLast = (goes: (record: IRecord) => boolean): void => {
    if (store.bytes <= store.capacity) return;
    // What ran in this request stands in the order in which it ended, so a reader comes behind what it read.
    const made: ReadonlySet<IRecord> = new Set([
      ...[...admitted].reverse(),
      ...[...store.records.values()].reverse(),
    ]);
    for (const record of made) {
      if (store.bytes <= store.capacity) return;
      if (!record.answer || !goes(record)) continue;
      tell(record);
      releaseAnswer(store, record);
      if (record.readers === 0) releaseRecord(store, record);
    }
  };
  dropLast((record) => bytesOf(store, record) > store.capacity);
  if (store.bytes > store.capacity)
    keepReached(store, ({ used }) => used === number, tell);
  dropLast(() => true);
  // Everything is given up before an observer can end the request by throwing.
  for (const event of events) store.observe?.(event);
}

/** Bytes that a record would hold if it stood alone. */
function bytesOf(store: IStore, record: IRecord): number {
  const { input, answer } = record.owners;
  let bytes: number = 0;
  for (const owner of answer.keys()) bytes += store.charges.get(owner)!.bytes;
  for (const owner of input.keys())
    if (!answer.has(owner)) bytes += store.charges.get(owner)!.bytes;
  return bytes;
}
