import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { sieve } from "./sieve";

/** Drop an answer. While somebody has read it, its digest stays, so that an equal one is known again. */
export function releaseAnswer(store: IStore, record: IRecord): void {
  sieve.remove(store, record);
  if (!record.answer) return;
  record.digest = record.readers && !record.query.opaque ? digestAnswer(store, record.answer) : null;
  record.answer = null;
  charge(store, record, "answer", new Map());
}
