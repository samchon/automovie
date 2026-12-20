/** One authored use of a motion, independent of shared calculations. */
export interface IAutoMovieMotionOccurrence {
  /** Stable root program id in the submitted scope. */
  readonly root: string;

  /**
   * Literal call and command ids from the root to the operation.
   *
   * @minItems 1
   */
  readonly path: readonly string[];

  /** Zero-based iteration at each enclosing repeat, outermost first. */
  readonly iterations: readonly number[];
}
