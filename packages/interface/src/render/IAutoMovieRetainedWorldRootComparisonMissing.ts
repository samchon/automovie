import type { IAutoMovieRetainedWorldRootComparison } from "./IAutoMovieRetainedWorldRootComparison";

/** A required input is absent. */
export interface IAutoMovieRetainedWorldRootComparisonMissing
  extends IAutoMovieRetainedWorldRootComparison.ISided {
  /** Some input could not be read. */
  readonly success: false;

  /** Discriminant: a required input is absent. */
  readonly type: "missing";

  /** The missing input. */
  readonly reason:
    | "record"
    | "manifest"
    | "source"
    | "still"
    | "cell"
    | "sample";
}
