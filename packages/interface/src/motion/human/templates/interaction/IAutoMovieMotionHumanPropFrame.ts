import type { IAutoMovieQuaternion } from "../../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** The contracts of a prop's frame on a bone. */
export namespace IAutoMovieMotionHumanPropFrame {
  /**
   * A resolved bone's world frame. The
   * bone's world position and rotation.
   */
  export interface IBoneBone {
    /** Resolved bone origin in world metres. */
    worldPosition: IAutoMovieVector3;
    /** Resolved bone orientation as a world unit quaternion. */
    worldRotation: IAutoMovieQuaternion;
  }
}
