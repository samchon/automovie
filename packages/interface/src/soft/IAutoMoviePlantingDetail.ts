/**
 * How finely a grown plant is drawn. A coarser level raises the lengths and
 * lowers the leaf share; the plant itself stays as it grew, so what a coarse
 * level draws, every finer one draws too.
 */
export interface IAutoMoviePlantingDetail {
  /**
   * Farthest a round limb's flat sides may lie under its true surface, metres.
   * It sets the sides of each limb, at least three.
   *
   * @exclusiveMinimum 0
   */
  tolerance: number;

  /**
   * Farthest apart two rings along a branch may stand, metres. Absent, rings
   * stand only where a branch starts, ends or turns.
   *
   * @exclusiveMinimum 0
   */
  ringSpacing?: number;

  /**
   * Radius at the base below which a branch is not drawn, metres.
   *
   * @minimum 0
   */
  minRadius: number;

  /**
   * Largest angle between a branch and the child at its tip that still carries
   * on as one limb, degrees. Keep it the same in every level.
   *
   * @minimum 0
   * @exclusiveMaximum 90
   */
  joinDeg: number;

  /**
   * Share of the leaves kept, by a rank each leaf takes from its id.
   *
   * @minimum 0
   * @maximum 1
   */
  leafShare: number;

  /**
   * Largest factor on a kept leaf's length and width. Kept leaves grow about
   * their bases until they cover what all the leaves covered, or to this.
   *
   * @minimum 1
   */
  maxLeafGrowth: number;
}
