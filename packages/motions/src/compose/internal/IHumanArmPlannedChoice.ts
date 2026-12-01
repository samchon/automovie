/*
 * A choice of the families' values.
 */
export interface IHumanArmPlannedChoice {
  /*
   * The values, by the families' keys.
   */
  values: Map<string, number[]>;

  /*
   * How many traces the choice read.
   */
  lays: number;
}
