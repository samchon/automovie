/** Animate an existing instance in the performance's environment. */
export interface IAutoMovieMotionPlacement {
  readonly type: "placement";
  /** Literal path segments from the environment root to the placed model. */
  readonly path: readonly [string, ...string[]];
  /** Zero-based selections in enclosing expansion order. Empty outside repeats. */
  readonly iterations: readonly number[];
}
