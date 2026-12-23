import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/** Degrees between an axis of one frame and an axis of another one, 0 to 180. */
export interface IAutoMovieStagingMeasureAngle {
  /** The variant. */
  readonly type: "angle";

  /** The first frame. */
  readonly a: IAutoMovieFrameReference;

  /** Unit axis in it. */
  readonly axisA: IAutoMovieVector3;

  /** The second frame. */
  readonly b: IAutoMovieFrameReference;

  /** Unit axis in it. */
  readonly axisB: IAutoMovieVector3;

  /**
   * Unit axis in `a` about which the angle is counted, after both axes are laid
   * square to it. The measure is then signed by the right-hand rule, from -180
   * to 180, and follows a turn without a jump inside one interval. Absent, it
   * is the unsigned angle in space.
   */
  readonly about?: IAutoMovieVector3;
}
