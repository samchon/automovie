import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";

/**
 * Drop an answer. While somebody has read it (or an in-flight reader will retain an edge
 * when `keepDigest` is true), its digest stays so an equal answer is recognized again.
 * The digest counts by the rule of `measureValue`, since many small ones add up.
 */
export function releaseAnswer(
  store: IStore,
  record: IRecord,
  keepDigest: boolean = false,
): void {
  if (!record.answer) return;
  record.digest =
    (record.readers > 0 || keepDigest) && !record.query.opaque
      ? digestAnswer(store, record.answer, record.query.frozen)
      : null;
  record.answer = null;
  // A reader may retain this record, including every path to a mutable buffer.
  record.spine = null;
  charge(
    store,
    record,
    "answer",
    record.digest === null
      ? NO_OWNERS
      : new Map([[{}, 8 + 2 * record.digest.length]]),
  );
}
