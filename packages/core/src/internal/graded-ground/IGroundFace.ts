import type { IAutoMovieHeightRule } from "@automovie/interface";

/** An area of the ground that is drawn apart from the rest, or left out. */
export interface IGroundFace {
  /** Convex pieces, counterclockwise as points of `x` and `z`. */
  readonly pieces: readonly (readonly IAutoMovieHeightRule.IBedCorner[])[];

  /** Whether its mesh is wanted; a hole has none. */
  readonly drawn: boolean;
}
