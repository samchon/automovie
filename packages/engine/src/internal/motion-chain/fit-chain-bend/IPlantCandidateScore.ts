/**
 * Residual and continuity keys under the solver's existing lexicographic order.
 */
export interface IPlantCandidateScore {
  /**
   * Actual target distance after rig-ROM clamping, model metres.
   */
  residual: number;

  /**
   * Lazy actual squared-radian turn; only an equal residual bucket can rank by
   * it.
   */
  continuity(): number;
}
