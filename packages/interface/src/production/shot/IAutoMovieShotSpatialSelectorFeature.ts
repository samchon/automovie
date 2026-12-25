import type { IAutoMovieFrameReference } from "../../staging/term/IAutoMovieFrameReference";

/** The `kind: "feature"` variant of `IAutoMovieShotSpatialSelector`. */
export interface IAutoMovieShotSpatialSelectorFeature {
  /** A place that moves with what the staging moves. */
  kind: "feature";

  /** The operand is the origin of this frame. */
  frame: IAutoMovieFrameReference;
}
