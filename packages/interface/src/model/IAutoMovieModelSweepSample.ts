/** Null requires certified clearance over the whole transition. */
export interface IAutoMovieModelSweepSample {
  readonly type: "sweep";
  /**
   * First contact fraction, if any.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly phase: number | null;
}
