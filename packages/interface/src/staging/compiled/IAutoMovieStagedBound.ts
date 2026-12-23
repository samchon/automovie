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
}
