import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { releaseRecord } from "./releaseRecord";

/**
 * Keep the chosen answers with everything that they were made from, and give up the rest.
 *
 * @param tell Is told of each answer that goes.
 */
export function keepReached(
  store: IStore,
  isChosen: (record: IRecord) => boolean,
  tell: (record: IRecord) => void,
): void {
  const all: readonly IRecord[] = [...store.records.values()];
  // A set gives what is added to it while it is walked.
  const reached: Set<IRecord> = new Set();
  for (let i: number = 0; i < all.length; ++i) {
    const record: IRecord = all[i]!;
    if (isChosen(record)) reached.add(record);
  }
  for (const { edges, lent } of reached) {
    for (const edge of edges)
      if (edge.type === "record") reached.add(edge.record);
    for (const record of lent) if (!record.released) reached.add(record);
  }
  // What a later request makes is not older than the present one.
  let oldest: number = store.requests;
  for (const record of all)
    if (reached.has(record)) oldest = Math.min(oldest, record.used);
    else {
      if (record.answer) tell(record);
      releaseRecord(store, record);
    }
  store.oldest = oldest;
}
