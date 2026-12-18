import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanTrace,
} from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * An effector follows a curve in a frame, from the curve's start as the
 * interval opens to its end as it closes.
 *
 * MoveIt's `CartesianInterpolator::computeCartesianPath`.
 */
export interface IMotionPathTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "path";

  /** The point that follows the curve. */
  readonly effector: IAutoMovieMotionHumanEffector;

  /** The curve. */
  readonly curve: IAutoMovieMotionHumanTrace.IPath;

  /** The frame the curve is expressed in, read at every second. */
  readonly frame: IAutoMovieMotionFrameTarget;

  /** The turns the contact leaves free along the curve; no contact when absent. */
  readonly freedom?: IAutoMovieMotionContactFreedom;

  /**
   * The share of the interval at which each point of a polyline is passed,
   * increasing from 0 to 1; left to the timing when absent.
   */
  readonly ratios?: readonly number[];
}
