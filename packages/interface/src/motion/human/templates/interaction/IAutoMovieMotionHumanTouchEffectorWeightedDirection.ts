import type { IAutoMovieMotionHumanTouchEffectorWeights } from "./IAutoMovieMotionHumanTouchEffectorWeights";

/**
 * A normalized blend of the three anatomical hand axes.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchEffectorWeightedDirection {
  /** Discriminant of the weighted blend. */
  readonly type: "weights";

  /** The weights of the blended axes. */
  readonly weights: IAutoMovieMotionHumanTouchEffectorWeights;

  /** Never present: a blend names no single axis. */
  readonly axis?: never;
}
