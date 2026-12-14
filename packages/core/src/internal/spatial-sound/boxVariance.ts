import type { IAutoMovieFormationBounds } from "@automovie/interface";

/**
 * The mean squared distance from the center of an axis-aligned box to a point
 * drawn uniformly inside it: `(hx^2 + hy^2 + hz^2)/3` over its half-extents.
 *
 * Each axis is independent and uniform over `[-h, h]`, whose second moment is
 * `h^2/3`; summing the three gives the whole. A degenerate box (one slot, or a
 * line of them) contributes zero on collapsed axes; a single member whose
 * bounds include visible geometry can still have nonzero modeled spread.
 */
export function boxVariance(bounds: IAutoMovieFormationBounds): number {
  const x: number = (bounds.max.x - bounds.min.x) / 2;
  const y: number = (bounds.max.y - bounds.min.y) / 2;
  const z: number = (bounds.max.z - bounds.min.z) / 2;
  return (x * x + y * y + z * z) / 3;
}
