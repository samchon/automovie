/** Lattice intervals of one chart with the deviation that they reach. */
export interface IAtlasSteps64 {
  /** Intervals along u, at least 1. */
  readonly u: number;

  /** Intervals along v, at least 1. */
  readonly v: number;

  /**
   * Largest distance from the middle of a chord to the chart along the ways
   * that state a deviation, millimetres. Null where both state a count.
   */
  readonly deviationMm: number | null;

  /** False where the stated number of vertices ended the division. */
  readonly kept: boolean;
}
