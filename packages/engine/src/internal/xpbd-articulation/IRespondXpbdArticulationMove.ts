/**
 * A response's velocity changes and joint rates, per unit multiplier.
 */
export interface IRespondXpbdArticulationMove {
  /**
   * Each state's spatial velocity change.
   */
  change: number[][];

  /**
   * Each edge's free-axis rate changes.
   */
  rates: number[][];
}
