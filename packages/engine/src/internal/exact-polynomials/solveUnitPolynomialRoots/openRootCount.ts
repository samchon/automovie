import type { ISturmPoint } from "./ISturmPoint";

/**
 * Count distinct roots strictly between two Sturm points.
 *
 * Sign variations skip zeros, so a root at `low` already gives its right-hand
 * variation and only a root at `high` is subtracted.
 */
export function openRootCount(low: ISturmPoint, high: ISturmPoint): number {
  return low.variations - high.variations - Number(high.root);
}
