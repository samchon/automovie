import type { ICandidateSolid } from "./ICandidateSolid";

/*
 * The first index of a top-height-descending list at or below one height.
 *
 * A binary search rather than a scan, because the bodies above a subject are
 * the many in a tall building and reading past them is the cost this ordering
 * exists to avoid.
 */
export function firstAtOrBelow(
  descending: readonly ICandidateSolid[],
  ceiling: number,
): number {
  let low: number = 0;
  let high: number = descending.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (descending[middle]!.solid.max.y > ceiling) low = middle + 1;
    else high = middle;
  }
  return low;
}
