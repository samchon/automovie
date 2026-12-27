import type { IAutoMoviePartClearanceBasis } from "./IAutoMoviePartClearanceBasis";

/** Unresolved clearance check returned as the partial value of a failed clearance query. */
export interface IAutoMoviePartUndecided extends IAutoMoviePartClearanceBasis {
  readonly type: "undecided";

  /** Time sub-interval `[start, end]` in seconds where verification stopped without a verdict. */
  readonly bracket: readonly [number, number];

  /** Cause preventing proof completion: refinement budget exhausted, unsupported shape, or unresolved input. */
  readonly reason: "budget" | "unsupported" | "unresolved";
}
