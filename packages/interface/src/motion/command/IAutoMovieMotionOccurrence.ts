/** One authored use of a motion, independent of shared calculations. */
export interface IAutoMovieMotionOccurrence {
  /**
   * Zero-based root ordinal in the program.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly root: number;

  /**
   * Child ordinals from the root to the operation.
   *
   * @minItems 1
   */
  readonly path: readonly number[];

  /** Zero-based iteration at each enclosing repeat, outermost first. */
  readonly iterations: readonly number[];
}
