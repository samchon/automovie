import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * A wall in its own frame, which starts at its first corner on the floor with
 * `+X` along the wall, `+Y` up and `+Z` to its left.
 */
export interface IBuildingWallSpan {
  /** That frame in the building. */
  readonly frame: IAutoMovieTransform;

  /** Length of the centre line, metres. */
  readonly length: number;

  /**
   * The stretch along `+X` where both faces run and which an opening can be cut
   * in, or `null` when the corners leave none.
   */
  readonly stretch: { readonly from: number; readonly to: number } | null;

  /**
   * What the wall has besides that stretch: convex areas at its ends, as points
   * whose `y` is the frame's `Z`.
   */
  readonly ends: readonly (readonly IAutoMoviePlanarPoint[])[];
}
