import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A route through world points, measured by arc length. */
export interface IAutoMovieMotionSpatialPath {
  /**
   * Metres. Consecutive points differ.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieVector3[];

  /** `smooth` keeps a continuous tangent; `smooth` when absent. */
  readonly join?: "smooth" | "straight";

  /** Whether the last point joins the first; false when absent. */
  readonly closed?: boolean;

  /** The direction the frame's +Y leans toward at the start; world +Y when absent. */
  readonly up?: IAutoMovieVector3;

  /** The turn about the tangent at each point, degrees, such as a track's cant. */
  readonly tilt?: readonly number[];
}
