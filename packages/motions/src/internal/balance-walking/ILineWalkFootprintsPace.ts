/**
 * A line walk's footprints.
 */
export interface ILineWalkFootprintsPace {
  /**
   * The steps, a foot's length each by default.
   */
  steps: number;

  /**
   * Each step along the line, signed, metres.
   */
  step: number;
}
