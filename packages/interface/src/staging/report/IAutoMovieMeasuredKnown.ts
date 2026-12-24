import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** A span in which a measure stays between two values. */
export interface IAutoMovieMeasuredKnown {
  /** The variant. */
  readonly type: "known";

  /** Seconds. Equal ends are one instant. */
  readonly interval: IAutoMovieMotionInterval;

  /** Least value. */
  readonly least: number;

  /** Greatest value. */
  readonly most: number;

  /** Value at the begin, read from the right. */
  readonly first: number;

  /** Value at the end, read from the left. */
  readonly last: number;

  /**
   * Whether both bounds hold at every instant of the span, or only at the instants
   * that were read.
   */
  readonly by: "proof" | "samples";
}
