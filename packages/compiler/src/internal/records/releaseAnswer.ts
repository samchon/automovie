import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { sieve } from "./sieve";

/**
 * Drop an answer. While somebody has read it, its digest stays, so that an equal one is known
 * again. The digest counts by the rule of `measureValue`, since many small ones add up.
 */
export function releaseAnswer(store: IStore, record: IRecord): void {
  sieve.remove(store, record);
  if (!record.answer) return;
  record.digest =
    record.readers && !record.query.opaque ? digestAnswer(store, record.answer) : null;
  record.answer = null;
  charge(
    store,
    record,
    "answer",
    record.digest === null
      ? new Map()
      : new Map([[{}, 8 + 2 * record.digest.length]]),
  );
}
