/*
 * The inclusive span of a face-local outline on both axes, in metres.
 */
export interface IPatternSpan {
  /*
   * Least U coordinate.
   */
  minU: number;

  /*
   * Greatest U coordinate.
   */
  maxU: number;

  /*
   * Least V coordinate.
   */
  minV: number;

  /*
   * Greatest V coordinate.
   */
  maxV: number;
}
