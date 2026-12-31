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

  /** Upper bound on the separation at the witness, in metres. */
  readonly gapUpperBound: number;

  /**
   * When true, the separation is strictly below the bound, so the bound may
   * equal the requested gap. When absent, the separation may equal the bound
   * and the bound must be strictly below the requested gap.
   */
  readonly gapUpperBoundExclusive?: true;
}
