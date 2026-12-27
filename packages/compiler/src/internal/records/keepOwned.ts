import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { inputHolds } from "./inputHolds";
import type { IForest } from "./inputs/IForest";
import { keepReached } from "./keepReached";

/**
 * Give up each answer whose owner is gone.
 *
 * An answer belongs to the declarations that it was made from, and one that read none belongs to the answers
 * that asked for it. Behind an edit a caller often goes back to the edition before it. So an answer stays that
 * was asked for in one of these two, or that is still right for declarations that are there. Whatever it was
 * made from stays with it, and everything else goes.
 *
 * @param forestsOf The declarations of an entry that can still be asked.
 * @param tell Is told of each answer that goes.
 */
export function keepOwned(
  store: IStore,
  forestsOf: (entry: string) => Iterable<IForest>,
  tell: (record: IRecord) => void,
): void {
  const known: Map<IForest, Map<IRecord, boolean>> = new Map();
  keepReached(
    store,
    (record) => {
      if (record.used > store.editions.before) return true;
      if (record.edges.length === 0) return false;
      for (const forest of forestsOf(record.entry)) {
        let tested: Map<IRecord, boolean> | undefined = known.get(forest);
        if (!tested) known.set(forest, (tested = new Map()));
        if (isRight(record, forest, tested)) return true;
      }
      return false;
    },
    tell,
  );
}

/** Whether everything that an answer was made from is still the same in some declarations. */
function isRight(
  record: IRecord,
  forest: IForest,
  tested: Map<IRecord, boolean>,
): boolean {
  const before: boolean | undefined = tested.get(record);
  if (before !== undefined) return before;
  const found: boolean = record.edges.every((edge) => (edge.type === "input"
    ? inputHolds(forest, edge, {})
    : edge.record.version === edge.version &&
      edge.record.serial === edge.serial &&
      isRight(edge.record, forest, tested)));
  tested.set(record, found);
  return found;
}
