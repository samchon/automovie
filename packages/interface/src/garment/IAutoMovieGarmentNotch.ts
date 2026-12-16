/** A correspondence mark on the stitch line. */
export interface IAutoMovieGarmentNotch {
  /** @minLength 1 */
  readonly id: string;
  /**
   * Fraction of the run's arc length from its first point.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly at: number;
}
