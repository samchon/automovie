import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** One compact formation-level transform state relative to its designed base. */
export interface IAutoMovieFormationMotionState {
  /** World-space translation in meters added to the designed formation anchor. */
  translation: IAutoMovieVector3;

  /** Heading offset added around the designed anchor, in degrees. */
  facingOffsetDeg: number;

  /**
   * Unit rotation in world axes about the moved anchor, applied after the
   * heading, such as that of the deck a unit stands on. None when absent.
   */
  tilt?: IAutoMovieQuaternion;

  /** Positive lateral and depth scale for bounded density deformation. */
  spacingScale: IAutoMovieFormationMotionState.ISpacingScale;
}

/** Named shapes of `IAutoMovieFormationMotionState`. */
export namespace IAutoMovieFormationMotionState {
  /** The `spacingScale` of `IAutoMovieFormationMotionState`. */
  export interface ISpacingScale {
    /** Left-to-right spacing multiplier. */
    lateral: number;

    /** Front-to-back spacing multiplier. */
    depth: number;
  }
}
