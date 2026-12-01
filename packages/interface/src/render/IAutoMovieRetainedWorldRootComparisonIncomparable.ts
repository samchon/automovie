import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** The two sides cannot be compared on the requested basis. */
export interface IAutoMovieRetainedWorldRootComparisonIncomparable
  extends IAutoMovieRetainedWorldRootComparison.ISided {
  /** The sides disagree or are ambiguous. */
  readonly success: false;

  /** Discriminant: the sides disagree or are ambiguous. */
  readonly type: "incomparable";

  /** The disagreement or ambiguity. */
  readonly reason:
    | "cell"
    | "sample"
    | "cue"
    | "clock"
    | "phase"
    | "role"
    | "world-frame";
}
