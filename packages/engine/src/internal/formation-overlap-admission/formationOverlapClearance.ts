import type { IFormationOverlapUnit } from "./IFormationOverlapUnit";

/**
 * For every LOD tier pair, find the widest radius sum whose vertical intervals
 * strictly overlap, then take the tier-pair minimum.
 *
 * Clearance must hold regardless of selected runtime tier, with vertical lift
 * applied to the right columns.
 *
 * No overlapping columns yield zero; validity relies on the column owner's
 * occupied-solid meaning.
 *
 * Vertical lift and returned horizontal clearance use model/world metres.
 *
 * All tier pairs and their column pairs are traversed, O(sum Lc*Rc), without
 * mesh vertex reads.
 *
 * Tier arrays are shared by candidate comparisons, but the coordinator
 * recomputes clearance rather than retaining a pair/lift cache.
 *
 * Only a scalar returns; tier arrays are borrowed and no collision world is
 * retained.
 */
export function formationOverlapClearance(
  left: IFormationOverlapUnit,
  right: IFormationOverlapUnit,
  lift: number,
): number {
  let least: number = Number.POSITIVE_INFINITY;
  for (const near of left.tiers)
    for (const far of right.tiers) {
      let widest: number = 0;
      for (const one of near)
        for (const other of far)
          if (
            Math.max(one.bottom, other.bottom + lift) <
              Math.min(one.top, other.top + lift) &&
            one.radius + other.radius > widest
          )
            widest = one.radius + other.radius;
      least = Math.min(least, widest);
    }
  return least;
}
