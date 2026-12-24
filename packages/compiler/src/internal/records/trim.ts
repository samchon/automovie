import type { IAutoMovieCompilerExecution } from "../../session";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { keepBeside } from "./keepBeside";
import { releaseAnswer } from "./releaseAnswer";
import { releaseRecord } from "./releaseRecord";
import { sieve } from "./sieve";
import { workOf } from "./workOf";

/**
 * Drop answers after a request until the rest fits the capacity: first those that
 * do not fit alone, then those that were not asked for since the hand last passed.
 * During a request nothing is dropped.
 */
export function trim(request: IRequest): void {
  const { store, base, admitted, loose }: IRequest = request;
  const events: IAutoMovieCompilerExecution[] = [];
  keepBeside(request);
  for (const record of [...loose, ...admitted])
    if (record.readers === 0 && (!record.answer ||
      record.address === null))
      releaseRecord(store, record);
  function drop(record: IRecord): void {
    if (store.observe) events.push(workOf(record, "evict", base.revision));
    releaseAnswer(store, record);
    if (record.readers === 0) releaseRecord(store, record);
  }
  function sweep(): void {
    while (store.bytes > store.capacity) {
      const record: IRecord | undefined = sieve.next(store);
      if (!record) return;
      drop(record);
    }
  }
  if (store.bytes > store.capacity) {
    // A reader ran after what it read. Going back, it is gone first, and what only it
    // read needs no digest.
    for (const record of [...admitted].reverse())
      if (record.answer && bytesOf(store, record) > store.capacity)
        drop(record);
    sweep();
  }
  for (const record of admitted) if (record.answer) sieve.insert(store, record);
  sweep();
  // Everything is dropped before an observer can end the request by throwing.
  for (const event of events) store.observe?.(event);
}

/** Bytes that a record would hold if it stood alone. */
function bytesOf(store: IStore, record: IRecord): number {
  const owners: Set<object> = new Set(
    Object.values(record.owners).flatMap((part) => [...part.keys()]),
  );
  let bytes: number = 0;
  for (const owner of owners) bytes += store.charges.get(owner)!.bytes;
  return bytes;
}
