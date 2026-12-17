/** A half-open output interval including any requested handles. */
export interface IAutoMovieExportRange {
  /** Evaluation mode. */
  readonly type: "range";

  /**
   * First included output frame, zero-based.
   *
   * @minimum 0
   * @maximum 9007199254740990
   * @multipleOf 1
   */
  readonly start: number;

  /**
   * First excluded output frame. Past-end requests fail without clamping.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly end: number;
}
