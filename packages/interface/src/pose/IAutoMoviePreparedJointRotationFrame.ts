import type { IAutoMovieJointRotationFrame } from "./IAutoMovieJointRotationFrame";
import type { IAutoMovieSwingTwistRegion } from "./IAutoMovieSwingTwistRegion";

/**
 * A joint frame whose swing region was built when the joint was prepared, for
 * the constraint it is read under.
 */
export interface IAutoMoviePreparedJointRotationFrame
  extends IAutoMovieJointRotationFrame {
  /** The swing region of that constraint. */
  readonly region: IAutoMovieSwingTwistRegion;
}
