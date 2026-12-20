/** Supply the film second of a clock landmark to a nested definition. */
export interface IAutoMovieMotionCutArgument {
  /** Resolve a projected instant on demand. */
  readonly type: "cut";

  /** Id of an earlier clock in the calling definition. */
  readonly slot: string;

  /**
   * Ordinal in that clock's ordered cuts.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /** Name of a seconds input in the called definition. */
  readonly target: string;
}
