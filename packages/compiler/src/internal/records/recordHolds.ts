import type { IEdge } from "./IEdge";
import type { IInputEdge } from "./IInputEdge";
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
  inner?: (edge: IEdge) => boolean,
  changed?: (edge: IInputEdge) => void,
): boolean {
  if (record.released || record.busy) return false;
  const before: boolean | undefined = tested.get(record);
  if (before !== undefined) return before;
  tested.set(record, false);
  try {
    const found = record.edges.every((edge) => {
      if (edge.inner.length) return inner?.(edge) ?? false;
      if (edge.type === "record")
        return edge.record.version === edge.version &&
          edge.record.serial === edge.serial &&
          recordHolds(edge.record, forest, tested, selection, inner, changed);
      if (inputHolds(forest, edge, selection, false)) return true;
      changed?.(edge);
      return false;
    });
    if (found) tested.set(record, true);
    return found;
  } finally {
    // A descendant may be busy now and available on the very next call.
    if (inner && tested.get(record) === false) tested.delete(record);
  }
}
