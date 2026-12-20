import type { AutoMovieGeometryMotionSampling } from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";

/** Values read at a window boundary for each approach. */
export interface IPlaybackBoundary<
  T = AutoMovieGeometryMotionSampling.IPlaybackSecond,
> {
  /** Value approached from inside the window. */
  readonly inward: T;

  /** Value read from both sides. */
  readonly both: T;

  /** Value held outside the window. */
  readonly held: T;
}
