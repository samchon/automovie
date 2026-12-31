import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Bounds the third rate of a slip over a part of a stretch between two knots, in world axes, metres
 * per second to the fourth.
 *
 * It is `Infinity` where only a shorter part can have a bound, and `null` where no part has one that
 * begins at the same second.
 */
export type SlipBend = (
  stretch: IAutoMovieMotionInterval,
  part: IAutoMovieMotionInterval,
  /** Index of the start of the part on the prepared slip grid, absent beside the grid. */
  sample?: number,
) => number | null;
