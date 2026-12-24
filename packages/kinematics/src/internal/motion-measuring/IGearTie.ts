/**
 * What a coupling that passes loads on does to the coordinates that it ties.
 *
 * The sum of the factors times the speeds of the coordinates is 0, in radians and metres per second.
 * So one unknown number times the factors is what the coupling gives to each of them, and it does no
 * work.
 */
export interface IGearTie {
  /** Numbers of the coordinates. */
  readonly coordinates: readonly number[];

  /** Their factors, of which the greatest has the size 1. */
  readonly factors: readonly number[];
}
