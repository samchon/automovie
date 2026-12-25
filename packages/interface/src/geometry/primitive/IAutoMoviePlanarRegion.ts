import type { IAutoMovieVector2 } from "./IAutoMovieVector2";

/**
 * One authored outer contour with optional holes in a common local XY metre
 * frame.
 *
 * Use finite simple rings with nonzero area, contours that neither cross nor
 * share a side, and no duplicated closing point. Two contours may touch in one
 * point as long as the region still hangs together. Winding may be selected
 * independently for each input ring.
 */
export interface IAutoMoviePlanarRegion {
  /**
   * Borrowed simple outer ring with at least three finite XY points. Supply no
   * repeated closing vertex because closure is implicit.
   *
   * @minItems 3
   */
  outer: readonly IAutoMovieVector2[];

  /**
   * Borrowed hole rings in declaration order, beside each other and within the
   * outer ring. Omission or an empty list describes no voids.
   */
  holes?: readonly (readonly IAutoMovieVector2[])[] | undefined;
}
