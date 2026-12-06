/**
 * A violated term.
 */
export interface IHumanArmViolation {
  /**
   * How far past its bound it lies, millimetres.
   */
  value: number;

  /**
   * The term's description.
   */
  what: string;
}
