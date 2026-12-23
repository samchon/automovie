/** One row of a table that is linear between rows and constant beyond them. */
export interface IAutoMovieRigFactor {
  /** The argument. Rows are listed in strictly rising order. */
  readonly at: number;

  /**
   * The factor there.
   *
   * @minimum 0
   */
  readonly factor: number;
}
