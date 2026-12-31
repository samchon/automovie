/** Lattice intervals of one chart with the deviation that they reach. */
export interface IAtlasSteps64 {
  /** Intervals along u, at least 1. */
  readonly u: number;

  /** Intervals along v, at least 1. */
  readonly v: number;

  /**
   * Deviation read between the chart and its cells, millimetres: the largest
   * distance from a chord along each way that states a deviation, and the twist
   * of a cell. Null where both ways state a count. Where the budget ended the
   * division, it holds what was read until then.
   */
  readonly deviationMm: number | null;

  /** False where the stated number of vertices ended the division. */
  readonly kept: boolean;
  /** Whole-cell interpolation bound in mm before adding the largest vertex error. */
  readonly interpolationMm?: number;
  /** Tightest requested distance in mm, or null for two fixed counts. */
  readonly targetMm?: number | null;
}
