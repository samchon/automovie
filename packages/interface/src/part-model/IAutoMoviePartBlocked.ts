import type { IAutoMoviePartClearanceBasis } from "./IAutoMoviePartClearanceBasis";
import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";

/** Witnessed clearance violation strictly below the requested minimum gap within the interval. */
export interface IAutoMoviePartBlocked extends IAutoMoviePartClearanceBasis {
  readonly type: "blocked";

  /** Pair of colliding or encroaching occurrence ids. */
  readonly pair: readonly [string, string];

  /** Time sub-interval `[start, end]` in seconds bracketing the witness violation. */
  readonly bracket: readonly [number, number];

  /** World frames at the two witness points on `pair`. */
  readonly witness: readonly [IAutoMoviePartFrame, IAutoMoviePartFrame];

  /** Proven separation upper bound at the witness in metres, strictly below the requested gap. */
  readonly gapUpperBound: number;
}
