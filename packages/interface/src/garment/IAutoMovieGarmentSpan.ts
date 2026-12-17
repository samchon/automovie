/** Directed interval of a stitch line in normalized arc length. */
export interface IAutoMovieGarmentSpan {
  /** @minLength 1 */
  readonly panel: string;
  /** @minLength 1 */
  readonly edge: string;
  /**
   * First station in sewing order.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly from: number;
  /**
   * Last station, distinct from the first.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly to: number;
}
