import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** Pair cells drawn at a named played cue occurrence on each side. */
export interface IAutoMovieRetainedWorldRootComparisonPlayedCue {
  /** Selects matched played occurrences. */
  readonly type: "played-cue";

  /** The occurrence expected in the earlier capture. */
  readonly earlier: IAutoMovieRetainedWorldRootComparison.IOccurrence;

  /** The occurrence expected in the later capture. */
  readonly current: IAutoMovieRetainedWorldRootComparison.IOccurrence;
}
