import type { AutoMovieMotionHumanTouchEffectorAxis } from "./AutoMovieMotionHumanTouchEffectorAxis";

/** A direction along one hand axis. */
export interface IAutoMovieMotionHumanTouchEffectorAxisDirection {
  /** Discriminant of the single axis. */
  readonly type: "axis";

  /** The hand axis. */
  readonly axis: AutoMovieMotionHumanTouchEffectorAxis;

  /** Never present: a single axis blends no weights. */
  readonly weights?: never;
}
