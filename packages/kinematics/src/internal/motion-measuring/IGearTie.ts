/**
 * What a gear or a closed loop of joints that passes loads on does to the coordinates that it ties.
 *
 * The sum of the factors times the speeds of the coordinates is 0, in radians and metres per second.
 * So one unknown number times the factors is what the tie gives to each of them, and it does no work.
 * One with a single coordinate keeps it where it is and bears its load.
 */
export interface IGearTie {
  /** Numbers of the coordinates. */
  readonly coordinates: readonly number[];

  /** Their factors, of which the greatest has the size 1. */
  readonly factors: readonly number[];
}
