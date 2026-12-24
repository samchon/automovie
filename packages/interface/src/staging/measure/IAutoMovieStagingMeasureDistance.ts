import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/** Metres between the origins of two frames, or along one direction of them. */
export interface IAutoMovieStagingMeasureDistance {
  /** The variant. */
  readonly type: "distance";

  /** The frame it is measured from, which gives the axes. */
  readonly from: IAutoMovieFrameReference;

  /** The frame it is measured to. */
  readonly to: IAutoMovieFrameReference;

  /**
   * Unit direction in the axes of `from`. The measure is then signed and counts
   * only that direction. Absent, it is the length of the straight line.
   */
  readonly along?: IAutoMovieVector3;
}
