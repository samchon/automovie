import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieResolvedFrame } from "../resolved/IAutoMovieResolvedFrame";

/** One relation as it was reached. */
export interface IAutoMovieStagedRelation {
  /** The statement with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /** Seconds in which it holds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Its first frame. */
  readonly a: IAutoMovieResolvedFrame;

  /** Its second frame. */
  readonly b: IAutoMovieResolvedFrame;

  /**
   * Number of the curve of the share of the place of `b` that `a` gives, 0 to 1,
   * or -1 when it gives the whole.
   */
  readonly lead: number;

  /**
   * Number of the curve of the point of touch in the world, or -1 when the
   * frames themselves meet.
   */
  readonly point: number;

  /**
   * Number of the curve of the force on `b` in the axes of `a`, newtons, or -1
   * when it was not computed.
   */
  readonly force: number;

  /**
   * Number of the curve of the moment on `b` about the point of touch, in the
   * axes of `a`, newton metres, or -1 when it was not computed.
   */
  readonly moment: number;
}
