/** Interrupt at a fraction of the realized duration. */
export interface IAutoMovieMotionActionShare {
  readonly type: "share";
  /**
   * Fraction of the played action.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly ratio: number;
}
