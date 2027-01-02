import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";
import { canSortOwners } from "./canSortOwners";
import { forgetOwners } from "./forgetOwners";
import { keepReached } from "./keepReached";
import { recordHolds } from "./recordHolds";

/**
 * Give up each answer whose owner is gone.
 *
 * An answer belongs to the declarations that it was made from, and one that read none belongs to the answers
 * that asked for it. Behind an edit a caller often goes back to the edition before it. So an answer stays that
 * was asked for in one of these two, or that is still right for declarations that are there. Whatever it was
 * made from stays with it. Within budget a borrowed occurrence also owns its earlier allocations.
 * Everything else goes. While every answer was asked for in these two, none can go
 * and none is visited.
 *
 * @param forestsOf The declarations of an entry that can still be asked.
 * @param tell Is told of each answer that goes.
 */
export function keepOwned(
  store: IStore,
  forestsOf: (entry: string) => Iterable<IForest>,
  tell: (record: IRecord) => void,
): void {
  if (store.oldest > store.editions.before) return;
  const index = store.ownerIndex;
  if (index && index.slots.size === store.records.size && index.pending.size === 0) return;
  // Bound sorting work by the cost of a complete ordered scan.
  const sparse = index && index.slots.size === store.records.size &&
    canSortOwners(index.pending.size, index.slots.size)
    ? index : undefined;
  if (!sparse) forgetOwners(store);
  const known: Map<IForest, Map<IRecord, boolean>> = new Map();
  const selection: ISelection = {};
  keepReached(
    store,
    (record) => {
      if (sparse && sparse.slots.get(record)!.incoming > 0) return true;
      if (record.used > store.editions.before) return true;
      if (record.edges.length === 0) return false;
      for (const forest of forestsOf(record.entry)) {
        let tested: Map<IRecord, boolean> | undefined = known.get(forest);
        if (!tested) known.set(forest, (tested = new Map()));
        if (recordHolds(record, forest, tested, selection, undefined, undefined, store)) return true;
      }
      return false;
    },
    tell,
    sparse,
    forestsOf,
  );
}
