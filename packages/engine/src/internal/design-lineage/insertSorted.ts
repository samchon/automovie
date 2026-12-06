import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Insert one id into a code-unit-sorted list, keeping it sorted.
 */
export function insertSorted(sorted: string[], id: string): void {
  let low: number = 0;
  let high: number = sorted.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (compareCodeUnits(sorted[middle]!, id) < 0)
      low = middle + 1;
    else high = middle;
  }
  sorted.splice(low, 0, id);
}
