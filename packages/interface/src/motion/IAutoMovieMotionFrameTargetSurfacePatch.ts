import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionTargetPoint } from "./IAutoMovieMotionTargetPoint";
import type { IAutoMovieMotionTargetShadow } from "./IAutoMovieMotionTargetShadow";

/** A point in the tangent plane of a frame, keeping that frame's rotation. */
export interface IAutoMovieMotionFrameTargetSurfacePatch<
  Of = IAutoMovieMotionFrameTarget,
  Centre = Of,
> {
  /** The variant. */
  type: "surfacePatch";

  /** The centre of the patch, with its +Y normal to the plane. */
  of: Centre;

  /** Where in the plane to place the origin. */
  placement:
    | IAutoMovieMotionFrameTargetSurfacePatch.IOffset
    | IAutoMovieMotionFrameTargetSurfacePatch.INearest<Of>;
}

/** The placements of an origin in a surface patch. */
export namespace IAutoMovieMotionFrameTargetSurfacePatch {
  /** A human surface can also begin at a point or a shadow target's aim. */
  export type IHumanCentre =
    | IAutoMovieMotionFrameTarget
    | IAutoMovieMotionTargetPoint
    | IAutoMovieMotionTargetShadow;

  /** A displacement in the tangent plane, in world-oriented axes. */
  export interface IOffset {
    /** The variant. */
    type: "offset";

    /**
     * Metres along world up projected onto the plane, or world forward for a
     * level plane.
     */
    up: number;

    /** Metres along the cross product of the projected up and the normal. */
    out: number;
  }

  /** The point of a disc nearest another frame's origin. */
  export interface INearest<Of = IAutoMovieMotionFrameTarget> {
    /** The variant. */
    type: "nearest";

    /** The disc's nonnegative radius, metres. */
    radius: number;

    /** The frame whose origin is approached, read at the same second. */
    toward: Of;
  }
}
