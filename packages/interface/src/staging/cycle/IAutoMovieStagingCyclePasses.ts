/** A number of passes. */
export interface IAutoMovieStagingCyclePasses {
  /** The variant. */
  readonly type: "passes";

  /**
   * How many.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly count: number;
}
