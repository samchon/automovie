import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** The order in which bodies are placed during an interval. */
export interface IAutoMovieStagedOrder {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Numbers of the bodies, a holder before what it holds. */
  readonly bodies: Int32Array;
}
