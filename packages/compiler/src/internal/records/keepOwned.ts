import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";
import { keepReached } from "./keepReached";
import { recordHolds } from "./recordHolds";

/**
 * Give up each answer whose owner is gone.
 *
 * An answer belongs to the declarations that it was made from, and one that read none belongs to the answers
 * that asked for it. Behind an edit a caller often goes back to the edition before it. So an answer stays that
 * was asked for in one of these two, or that is still right for declarations that are there. Whatever it was
 * made from stays with it, and everything else goes. While every answer was asked for in these two, none can go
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
  const known: Map<IForest, Map<IRecord, boolean>> = new Map();
  const selection: ISelection = {};
  keepReached(
    store,
    (record) => {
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
  );
}
