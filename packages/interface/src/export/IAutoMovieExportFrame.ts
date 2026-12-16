/** A frozen production frame. */
export interface IAutoMovieExportFrame {
  /** Evaluation mode. */
  readonly type: "frame";

  /**
   * Zero-based integer output frame.
   *
   * @minimum 0
   * @maximum 9007199254740990
   * @multipleOf 1
   */
  readonly frame: number;
}
