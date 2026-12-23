/**
 * Reuse the clock of an earlier declared command in this invocation.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPreparedTiming {
  /** The compiler must resolve the clock before dependent parts. */
  readonly type: "prepared";

  /** Named clock command in the same lexical scope. */
  readonly command: string;

  /** Suppress duplicate phase events only upon reaching final publication. */
  readonly events?: "omit";
}
