import type { IAutoMovieExplicitInstanceTransform } from "./IAutoMovieExplicitInstanceTransform";

/** The `kind: "explicit"` variant of `IAutoMovieInstanceSetLayout`. */
export interface IAutoMovieInstanceSetLayoutExplicit {
  /**
   * Source-authored local transform block, placed under the set heading and
   * anchor.
   */
  kind: "explicit";

  /** One exact entry per declared slot, in stable slot order. */
  transforms: IAutoMovieExplicitInstanceTransform[];
}
