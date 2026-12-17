/** A frozen evaluation with no animation tracks. */
export interface IAutoMovieExportSnapshot {
  /** Evaluation mode. */
  readonly type: "snapshot";

  /** Bound evaluation ID, including the scene's composed layers if applicable. */
  readonly clip: string;

  /**
   * Time in seconds from the start of the evaluation, including its end.
   *
   * @minimum 0
   */
  readonly seconds: number;
}
