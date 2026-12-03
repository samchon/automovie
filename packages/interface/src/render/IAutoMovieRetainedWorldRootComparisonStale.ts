import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** An input no longer matches its sealed digest. */
export interface IAutoMovieRetainedWorldRootComparisonStale
  extends IAutoMovieRetainedWorldRootComparison.ISided {
  /** Some input changed since capture. */
  readonly success: false;

  /** Discriminant: an input no longer matches its sealed digest. */
  readonly type: "stale";

  /** The changed input. */
  readonly reason: "record" | "manifest" | "source" | "still";
}
