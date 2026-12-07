/**
 * A quantity linear in the line's parameter: `start + rate t`.
 */
export interface ILinear {
  /**
   * Its value at the line's start.
   */
  start: number;

  /**
   * Its change per unit parameter.
   */
  rate: number;
}
