import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** What a body cannot leave during an interval. */
export interface IAutoMovieStagedBound {
  /** Number of the body. */
  readonly body: number;

  /** Number of the link, or -1 for the whole body. */
  readonly link: number;

  /** The interval that is bounded. */
  readonly interval: IAutoMovieMotionInterval;

  /** Least corner of the volume in the world, metres. */
  readonly least: IAutoMovieVector3;

  /** Greatest corner of the volume in the world, metres. */
  readonly most: IAutoMovieVector3;

  /**
   * Speed that no point of its solids and no origin of its links exceeds, metres
   * per second.
   */
  readonly speed: number;

  /** Turning speed that no link exceeds, degrees per second. */
  readonly turn: number;

  /**
   * Acceleration that no point which `speed` covers exceeds between two knots, metres
   * per second squared. It is 0 for an interval without length, which has no inside.
   */
  readonly acceleration: number;

  /**
   * Greatest change of the turning velocity of a link between two knots, degrees per
   * second squared.
   */
  readonly spin: number;

  /**
   * What the velocity of one of these points changes at most by all jumps together that
   * lie inside the interval, metres per second.
   *
   * At an impact a velocity jumps, and no acceleration tells it. So a velocity changes over
   * the interval by at most `acceleration` times its length and this.
   */
  readonly leap: number;
}
