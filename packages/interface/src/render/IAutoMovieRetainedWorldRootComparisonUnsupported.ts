import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** An input lacks a form the comparison can admit. */
export interface IAutoMovieRetainedWorldRootComparisonUnsupported
  extends IAutoMovieRetainedWorldRootComparison.ISided {
  /** Some input cannot support this comparison. */
  readonly success: false;

  /** Discriminant: an input lacks an admissible form. */
  readonly type: "unsupported";

  /** The unsupported input. */
  readonly reason: "record" | "manifest" | "source" | "cue";
}
