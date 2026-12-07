/**
 * A choice of the families' values.
 */
export interface IHumanArmPlannedChoice<Trial = never> {
  /**
   * Each family's values, in the families' order.
   */
  values: number[][];

  /**
   * What the plan's admission gave for those values, when it admitted them:
   * the plan's reading of the choice that it keeps, so no caller reads it
   * again; none where no value was admitted.
   */
  trial: Trial | undefined;

  /**
   * How many traces the choice read.
   */
  lays: number;
}
