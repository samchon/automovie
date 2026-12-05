/*
 * The trick ride's schedule.
 */
/**
 * A second's figure and its transfer's share.
 */
export interface IHumanTrickFigureAt {
  /**
   * The current figure's index.
   */
  index: number;

  /**
   * The minimum-jerk share of its transfer, 0 to 1.
   */
  ratio: number;
}
