/**
 * One height of a swept mesh where curves start, end, divide or join, or a flat
 * piece lies.
 *
 * Two neighbouring sections of the loft hold its curves, seen from below and
 * from above. Both lie in the one plane at `coordinateMm`, and all that is
 * between them are pieces of that plane.
 */
export interface IAutoMovieRecoveryLevel {
  /** The height, in millimetres. */
  coordinateMm: number;

  /** Coordinate of the section with the curves from below. */
  beforeMm: number;

  /**
   * Coordinate of the section with the curves above: the next number after
   * `beforeMm`, so that sections stay in increasing order.
   */
  afterMm: number;
}
