import type { IAutoMovieMotionHumanTouchEffectorWeights } from "./IAutoMovieMotionHumanTouchEffectorWeights";

/** A normalized blend of the three anatomical hand axes. */
export interface IAutoMovieMotionHumanTouchEffectorWeightedDirection {
  /** Discriminant of the weighted blend. */
  readonly type: "weights";

  /** The weights of the blended axes. */
  readonly weights: IAutoMovieMotionHumanTouchEffectorWeights;

  /** Never present: a blend names no single axis. */
  readonly axis?: never;
}
