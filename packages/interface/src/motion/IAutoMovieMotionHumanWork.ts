/**
 * One costly call made while preparing a motion. Sampling makes none, so a
 * test that counts them while it samples expects zero.
 */
export interface IAutoMovieMotionHumanWork {
  /** What was run: a linear or joint solve, a pose fit, or a search. */
  kind: "solve" | "fit" | "search";

  /** The operation, such as `AutoMovieEngineMotionTwoBone.prepare`. */
  operation: string;

  /** The command that ran it, such as `AutoMovieMotionHumanReach.arm`. */
  command: string;
}
