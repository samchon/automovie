/**
 * What an axis's search found.
 */
export interface IHumanArmPlannedAxisFound<Trial> {
  /**
   * The admitted value; absent where none admits.
   */
  value?: number;

  /**
   * What the admission read at that value.
   */
  trial?: Trial;

  /**
   * How many values it read.
   */
  lays: number;
}
