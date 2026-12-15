import type { AutoMovieMotionHumanHandAxis } from "./AutoMovieMotionHumanHandAxis";

/** A direction along one named floor-frame axis. */
export interface IAutoMovieMotionHumanHandAxisDirection {
  /** Discriminant of the named axis. */
  type: "axis";

  /** The floor-frame axis. */
  axis: AutoMovieMotionHumanHandAxis;

  /** Never present: an axis direction blends no axes. */
  between?: never;

  /** Never present: an axis direction has no blend share. */
  share?: never;

  /** Never present: an axis direction states no components. */
  explicit?: never;

  /** Never present: an axis direction needs no citation. */
  source?: never;
}
