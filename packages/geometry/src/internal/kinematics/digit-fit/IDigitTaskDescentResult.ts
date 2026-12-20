/**
 * Actual final accepted point and primary data, retained until its caller
 * releases them.
 */
export interface IDigitTaskDescentResult {
  /**
   * Final projected variables, in the original variable units and order.
   */
  values: number[];

  /**
   * Primary residual at values, metres, with its original dimension.
   */
  primary: readonly number[];

  /**
   * Primary derivatives at values, metres per variable unit, in
   * task-row/variable-column order.
   */
  primaryJacobian: readonly (readonly number[])[];
}
