import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** The `kind: "angle"` variant of `Parameter`. */
export interface IAutoMovieSolidIntersectionParameterAngle {
  /**
   * Uses the rotating plane about centre as t in radians; the seed and
   * continuation choose its local branch.
   */
  kind: "angle";

  /** The footprint's centre, mm. */
  centre: AutoMovieVector3Tuple;

  /** The axis's direction, the host's outward normal there. */
  normal: AutoMovieVector3Tuple;

  /** The direction of `t = 0`; its part along `normal` is removed. */
  reference: AutoMovieVector3Tuple;
}
