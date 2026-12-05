/**
 * A ballet step's admitted turnout, position and turns.
 */
export interface IBalletStepAdmitted {
  /**
   * The turnout, degrees.
   */
  turnout: number;

  /**
   * The position of the feet, one to five.
   */
  position: number;

  /**
   * The turns, one or two.
   */
  turns: number;
}
