import type { AutoMovieCompilerSide } from "../../compiler/AutoMovieCompilerSide";
import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** One single moment, with optional limit side across a discontinuity (#8546). */
export interface IAutoMovieStagingMoment {
  /** The variant. */
  readonly type: "moment";

  /** The moment. */
  readonly at: IAutoMovieInstantReference;

  /**
   * Optional explicit limit side (`"left"` before or `"right"` after) at this
   * moment without shifting time. Omitted preserves the default rule: left at a
   * standalone moment or interval end, right at an interval start.
   */
  readonly side?: AutoMovieCompilerSide;
}
