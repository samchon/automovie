/**
 * Scalar score supplied by the articulation's bounded search.
 */
export interface IHingedSwivelComparisonScore {
  /**
   * Actual legality excess in degrees, compared first.
   */
  overshoot: number;
  /**
   * Certified lower bound of the overshoot, known without reading it.
   */
  floor?: number;
  /**
   * Whether the overshoot is above 0, agreeing with it, where that is cheaper
   * to learn than the overshoot itself.
   */
  positive?: () => boolean;
  /**
   * Actual deviation, or its certified lower bound when exact is supplied.
   */
  deviation: number;
  /**
   * Pure exact deviation under this candidate's unchanged objective.
   */
  exact?: () => number;
  /**
   * Pure optional second key under the same unchanged objective.
   */
  tiebreak?: () => number;
}
