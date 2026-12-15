import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** The contracts of a region of a striking body. */
export namespace IAutoMovieMotionHumanStrikingBody {
  /**
   * A region of a body at its resolved bones.
   * World point and outward normal.
   */
  export interface IRegionResult {
    /** Struck body-region contact point in world metres. */
    point: IAutoMovieVector3;
    /** Outward normal of the struck body region in world coordinates. */
    normal: IAutoMovieVector3;
  }
}
