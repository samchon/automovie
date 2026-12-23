import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePerformanceReader } from "../../motion/IAutoMoviePerformanceReader";

/** The `kind: "feature"` variant of `IAutoMovieShotSpatialSelector`. */
export interface IAutoMovieShotSpatialSelectorFeature {
  /** A joint, part or site of any performer, wherever its motion puts it. */
  kind: "feature";

  /** The named frame. */
  frame: IAutoMoviePerformanceReader.IFrameRequest;

  /** Metres from the origin of the frame, along its own axes. Omitted, zero. */
  offset?: IAutoMovieVector3;
}
