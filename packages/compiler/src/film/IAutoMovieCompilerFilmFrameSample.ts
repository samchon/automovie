/** A regular sample on the requested frame grid. */
export interface IAutoMovieCompilerFilmFrameSample {
  readonly type: "frame";
  /**
   * Zero-based frame index.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;
}
