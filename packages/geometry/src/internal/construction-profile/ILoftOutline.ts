import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** One section's outline over the loop's shared phase. */
export interface ILoftOutline {
  /** Phases of its knots, increasing from the loop's origin. */
  phases: readonly number[];

  /** Phases of its corners. */
  corners: readonly number[];

  /**
   * Point and first and second derivatives by phase, millimetres. At a corner
   * the side of the arc that holds `within` is read.
   */
  at: (
    phase: number,
    within: number,
  ) => [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
}
