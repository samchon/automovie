import type { AutoMovieMotionHumanTouchEffectorAxis } from "./AutoMovieMotionHumanTouchEffectorAxis";

/**
 * A direction along one hand axis.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchEffectorAxisDirection {
  /** Discriminant of the single axis. */
  readonly type: "axis";

  /** The hand axis. */
  readonly axis: AutoMovieMotionHumanTouchEffectorAxis;

  /** Never present: a single axis blends no weights. */
  readonly weights?: never;
}
