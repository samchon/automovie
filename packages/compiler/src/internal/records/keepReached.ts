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
    // Only a surviving borrower can own an earlier allocation. A capacity
    // pass always ignores this history, as does a different occurrence.
    const history = forestsOf !== undefined && store.bytes <= store.historyCapacity;
    let owners: Set<string> | undefined;
    function remember(record: IRecord): void {
      const owner = record.query.historyOwner!(record.key.input);
      if (owners?.has(owner)) return;
      if (trial) releases!.push(trial.reserve(8, "cleanup"));
      (owners ??= new Set()).add(owner);
    }
    for (const parent of reached) {
      const { edges, lent } = parent;
      // A proven borrower outside the sparse walk contributes an incoming link.
      if (history && parent.query.historyOwner && sparse && sparse.slots.get(parent)!.incoming > 0)
        remember(parent);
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
        if (history && record.query.historyOwner) remember(record);
        if (trial) {
          if (reached.has(record)) continue;
          releases!.push(trial.reserve(8, "cleanup"));
        }
        reached.add(record);
      }
    }
    // Mark before releasing anything. The shared allocation can precede
    // its occurrence in insertion order. Never promote a history to an owner.
    if (owners) {
      trial?.debit("dependencies", all.length);
      for (const record of all) {
        if (!record.query.historyOwner || reached.has(record) || record.retry ||
            !record.answer?.success || record.edges.length ||
            !owners.has(record.query.historyOwner(record.key.input))) continue;
        if (trial) releases!.push(trial.reserve(8, "cleanup"));
        reached.add(record);
        trial?.debit("dependencies", record.lent.length);
        for (const leaf of record.lent) {
          if (leaf.released || reached.has(leaf) || (sparse && !sparse.pending.has(leaf))) continue;
          if (trial) releases!.push(trial.reserve(8, "cleanup"));
          reached.add(leaf);
        }
      }
    }
    // What a later request makes is not older than the present one.
    let oldest: number = store.requests;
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
