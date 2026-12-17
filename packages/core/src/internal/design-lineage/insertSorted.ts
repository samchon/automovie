import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Insert one id into a code-unit-sorted list, keeping it sorted.
 */
export function insertSorted(sorted: string[], id: string): void {
  // The comparison with the id ascends along the list and is zero at the id.
  const at: number = prepareFirstAtOrAfter(
    sorted.length,
    (index: number): number => compareCodeUnits(sorted[index]!, id),
  )(0);
  sorted.splice(at, 0, id);
}
