/** Reuse the clock of an earlier declared command in this invocation. */
export interface IAutoMovieMotionHumanPreparedTiming {
  /** The compiler must resolve the clock before dependent parts. */
  readonly type: "prepared";

  /** Named clock command in the same lexical scope. */
  readonly command: string;

  /** Suppress duplicate phase events only upon reaching final publication. */
  readonly events?: "omit";
}
