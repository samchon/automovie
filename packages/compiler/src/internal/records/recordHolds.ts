import type { IRecord } from "./IRecord";
import { inputHolds } from "./inputHolds";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";

/** Whether everything that an answer was made from is still the same in some declarations. */
export function recordHolds(
  record: IRecord,
  forest: IForest,
  tested: Map<IRecord, boolean>,
  selection: ISelection,
): boolean {
  if (record.released || record.busy) return false;
  const before: boolean | undefined = tested.get(record);
  if (before !== undefined) return before;
  tested.set(record, false);
  const found: boolean = record.edges.every((edge) => !edge.inner.length && (edge.type === "input"
    ? inputHolds(forest, edge, selection, false)
    : edge.record.version === edge.version &&
      edge.record.serial === edge.serial &&
      recordHolds(edge.record, forest, tested, selection)));
  tested.set(record, found);
  return found;
}
