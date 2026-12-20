/** Source position of an authored node, resolved again when reporting. */
export interface IAutoMovieCompilerLocation {
  /** Module-relative source file. */
  readonly file: string;

  /**
   * One-based source line.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly line: number;

  /**
   * One-based UTF-16 column on that line.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly column: number;
}
