import type { ISturmPoint } from "./ISturmPoint";

/** At a square-free root, ignoring zeros gives the right-hand variation. */
export function openRootCount(low: ISturmPoint, high: ISturmPoint): number {
  return low.variations - high.variations - Number(high.root);
}
