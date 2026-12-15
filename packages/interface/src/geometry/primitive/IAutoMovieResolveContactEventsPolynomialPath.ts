import type { IAutoMovieMotionTrajectoryInterval } from "../../motion/trajectory/IAutoMovieMotionTrajectoryInterval";
import type { IAutoMovieQuaternion } from "./IAutoMovieQuaternion";

/**
 * Fixed orientation and contiguous Hermite world translation cells.
 *
 * A sphere impact pairs this path with another fixed-orientation translation.
 * Each shared knot has one position and can have different one-sided rates.
 * The cell to its right owns the knot in a half-open contact search.
 * Distinct roots between the same adjacent representable seconds give a
 * resolution issue for a search that reaches them first.
 */
export interface IAutoMovieResolveContactEventsPolynomialPath {
  /** Discriminates a polynomial translation path. */
  readonly type: "polynomial-translation";

  /** The fixed world orientation. */
  readonly rotation: IAutoMovieQuaternion;
  /**
   * Ordered cells of positive finite width, with XYZ positions in metres and
   * rates in metres per second.
   */
  readonly intervals: readonly IAutoMovieMotionTrajectoryInterval[];
}
