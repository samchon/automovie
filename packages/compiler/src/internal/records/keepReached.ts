import type { IOwnerIndex } from "./IOwnerIndex";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { indexOwners } from "./indexOwners";
import type { IForest } from "./inputs/IForest";
import { releaseAll } from "./releaseAll";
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
  sparse?: IOwnerIndex,
  forestsOf?: (entry: string) => Iterable<IForest>,
): void {
  const trial = store.activeTrial;
  const count = sparse ? sparse.pending.size : store.records.size;
  const release = trial?.reserve(8 * count, "cleanup");
  const releases: (() => void)[] | undefined = trial ? [] : undefined;
  try {
    trial?.debit("operations", count);
    trial?.debit("traversed", 8 * count);
    const all: IRecord[] = sparse
      ? [...sparse.pending].sort((a, b) => {
          trial?.debit("operations");
          return sparse.slots.get(a)!.order - sparse.slots.get(b)!.order;
        })
      : [...store.records.values()];
    // A set gives what is added to it while it is walked.
    const reached: Set<IRecord> = new Set();
    // The initial snapshot contains distinct records. Only dependencies
    // can revisit one, and only a metered insertion needs a prior lookup.
    for (const record of all) {
      trial?.debit("dependencies");
      if (!isChosen(record)) continue;
      if (trial) releases!.push(trial.reserve(8, "cleanup"));
      reached.add(record);
    }
    for (const { edges, lent } of reached) {
      trial?.debit("dependencies", edges.length + lent.length);
      for (const edge of edges) {
        if (edge.type !== "record" || (sparse && !sparse.pending.has(edge.record))) continue;
        if (trial) {
          if (reached.has(edge.record)) continue;
          releases!.push(trial.reserve(8, "cleanup"));
        }
        reached.add(edge.record);
      }
      for (const record of lent) {
        if (record.released || (sparse && !sparse.pending.has(record))) continue;
        if (trial) {
          if (reached.has(record)) continue;
          releases!.push(trial.reserve(8, "cleanup"));
        }
        reached.add(record);
      }
    }
    // What a later request makes is not older than the present one.
    let oldest: number = store.requests;
    // Reached may also contain addressless records. Even this upper bound
    // on moves must cost less than visiting the retired rows again.
    const compact = !sparse && forestsOf && reached.size >= 2 && 2 * reached.size < all.length;
    let survivors: number = 0;
    for (let i = 0; i < all.length; ++i) {
      const record = all[i]!;
      trial?.debit("dependencies");
      if (reached.has(record)) {
        oldest = Math.min(oldest, record.used);
        if (compact) {
          if (survivors !== i) {
            trial?.debit("operations");
            trial?.debit("traversed", 8);
            all[survivors] = record;
          }
          ++survivors;
        }
      } else {
        if (record.answer) tell(record);
        releaseRecord(store, record);
      }
    }
    if (!sparse) {
      store.oldest = oldest;
      // The write cursor never passes the read cursor. Preserve the
      // original order without reopening the table or visiting retired rows.
      if (forestsOf) {
        if (compact) all.length = survivors;
        indexOwners(store, forestsOf, all);
      }
    }
  } finally {
    if (releases && release) releaseAll(releases, [release]);
  }
}
