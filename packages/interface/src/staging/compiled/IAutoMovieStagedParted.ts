import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/**
 * A link that has come off its body for good. What hangs on it goes with it.
 *
 * From the begin of the interval on the curves here place the link in the world, and its
 * joint, whose coordinates keep their last values, places nothing.
 */
export interface IAutoMovieStagedParted {
  /** Number of the link in the rig. */
  readonly link: number;

  /** From the second at which it came off to the end of the body. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the curve of its place. */
  readonly place: number;

  /** Number of the curve of its attitude. */
  readonly attitude: number;
}
