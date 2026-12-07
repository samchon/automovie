/*
 * A composition's score against the target.
 */
export interface IScore {
  /**
   * Absolute normalized target dot.
   */
  value: number;

  /**
   * Four-product roundoff radius.
   */
  error: number;
}
