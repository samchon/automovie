import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagedCurve } from "../compiled/IAutoMovieStagedCurve";

/**
 * The curves of one body over a span of time: a motion, or the correction that
 * lies on it.
 *
 * A correction has places and values that are added, and turns that are applied
 * in the root's own axes before those of the motion.
 */
export interface IAutoMovieResolvedPieces {
  /** Number of the body. */
  readonly body: number;

  /** Seconds that the curves cover. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Number of the relation in whose frame the root's curves are stated, or -1
   * for the world. A held body takes its holder's frame, so that it cannot
   * leave it.
   */
  readonly holder: number;

  /** The root's place, or `null` when these curves say nothing of it. */
  readonly place: IAutoMovieStagedCurve | null;

  /** The root's attitude, or `null` when these curves say nothing of it. */
  readonly attitude: IAutoMovieStagedCurve | null;

  /**
   * The curve of each coordinate. `null` keeps the rest value in a motion and
   * changes nothing in a correction.
   */
  readonly coordinates: readonly (IAutoMovieStagedCurve | null)[];
}
