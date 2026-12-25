/** Explicit branch and organ population caps for one planting recipe. */
export interface IAutoMoviePlantingLimits {
  /**
   * Branches this recipe may emit, each a straight section of a limb; a positive
   * integer.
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
