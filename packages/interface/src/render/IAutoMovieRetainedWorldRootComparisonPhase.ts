import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/**
 * Pair cells at the same fraction of declared corresponding intervals, a
 * monotonic linear phase map. Use it for a take whose pace changes: equal
 * presentation time then compares different moments of the action.
 */
export interface IAutoMovieRetainedWorldRootComparisonPhase {
  /** Selects matched phase. */
  readonly type: "phase";

  /** The earlier take's interval in output seconds, start before end. */
  readonly earlier: IAutoMovieRetainedWorldRootComparison.IPhaseInterval;

  /** The later take's corresponding interval in output seconds. */
  readonly current: IAutoMovieRetainedWorldRootComparison.IPhaseInterval;
}
