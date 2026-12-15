import type { IAutoMovieQuaternion } from "../../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * The contracts of a carried posture.
 */
export namespace IAutoMovieMotionHumanCarryHumanPosture {
  /** A rigid world frame. */
  export interface IFrame {
    /** Origin, world metres. */
    position: IAutoMovieVector3;

    /** Rotation to the world. */
    rotation: IAutoMovieQuaternion;
  }
}
