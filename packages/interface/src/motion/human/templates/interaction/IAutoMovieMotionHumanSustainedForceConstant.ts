import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** A force constant over the whole interval. */
export interface IAutoMovieMotionHumanSustainedForceConstant {
  /** Discriminant of the constant force. */
  type: "constant";

  /** The world force, newtons. */
  value: IAutoMovieVector3;

  /** Never present: a constant force has no rule. */
  read?: never;
}
