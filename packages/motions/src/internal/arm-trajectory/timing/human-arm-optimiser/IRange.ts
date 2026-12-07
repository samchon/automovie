/**
 * A variable's hard range as a step from the iterate.
 */
export interface IRange {
  /**
   * The least step.
   */
  low: number;

  /**
   * The greatest step.
   */
  high: number;

  /**
   * The trust box's scale in the variable's own units.
   */
  scale: number;
}
