import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagedCurve } from "../compiled/IAutoMovieStagedCurve";
import type { IAutoMovieResolvedPartedPieces } from "./IAutoMovieResolvedPartedPieces";

/**
 * The curves of one body over a span of time: a motion, or the correction that
 * lies on it.
 *
 * Every number of a correction is added to that of the motion, those of an
 * attitude before it is brought to unit length. So their sum is again one cubic
 * for each piece.
 */
export interface IAutoMovieResolvedPieces {
  /** Number of the body. */
  readonly body: number;

  /** Seconds that the curves cover. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Number of the relation in whose frame the root's curves are stated, or -1
   * for the world. The axes are those of the holder's link that the relation
   * names, and not of its root or of the relation's frame. A held body takes its
   * holder's link, so that it cannot leave it.
   */
  readonly holder: number;

  /** The root's place, or `null` when these curves say nothing of it. */
  readonly place: IAutoMovieStagedCurve | null;

  /** The root's attitude, or `null` when these curves say nothing of it. */
  readonly attitude: IAutoMovieStagedCurve | null;

  /** The curve of each coordinate, or `null` where it does not move. */
  readonly coordinates: readonly (IAutoMovieStagedCurve | null)[];

  /**
   * The value of each coordinate without a curve. In a correction it is 0 where
   * nothing changes.
   */
  readonly still: Float64Array;

  /** Links that are off during a part of the interval. Absent, none is. */
  readonly parted?: readonly IAutoMovieResolvedPartedPieces[];
}
