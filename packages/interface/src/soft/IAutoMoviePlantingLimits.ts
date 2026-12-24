/** Explicit branch and organ population caps for one planting recipe. */
export interface IAutoMoviePlantingLimits {
  /**
   * Branch segments this recipe may emit; a positive integer.
   *
   * @exclusiveMinimum 0
   */
  maxBranches: number;

  /**
   * Organs of all kinds this recipe may emit; a non-negative integer.
   *
   * @minimum 0
   */
  maxOrgans: number;
}
