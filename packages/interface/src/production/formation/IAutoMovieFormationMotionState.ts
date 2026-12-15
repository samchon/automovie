import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** One compact formation-level transform state relative to its designed base. */
export interface IAutoMovieFormationMotionState {
  /** World-space translation in meters added to the designed formation anchor. */
  translation: IAutoMovieVector3;

  /** Heading offset added around the designed anchor, in degrees. */
  facingOffsetDeg: number;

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
