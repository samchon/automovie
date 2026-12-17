import type { IAutoMovieMotionTargetPerson } from "../target/IAutoMovieMotionTargetPerson";
import type { IAutoMovieMotionTargetPoint } from "../target/IAutoMovieMotionTargetPoint";
import type { IAutoMovieMotionTargetShadow } from "../target/IAutoMovieMotionTargetShadow";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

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
  /**
   * A human surface can also begin at the aim of a point, a shadow or a
   * person target. A person target's aim is the surface point its `tangent`
   * lays beside the region, with its +Y the outward normal there and its +Z
   * the world up projected into the tangent plane (world forward where that
   * projection vanishes).
   */
  export type IHumanCentre =
    | IAutoMovieMotionFrameTarget
    | IAutoMovieMotionTargetPoint
    | IAutoMovieMotionTargetShadow
    | IAutoMovieMotionTargetPerson;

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

    /**
     * The disc's nonnegative radius, metres.
     *
     * @minimum 0
     */
    radius: number;

    /** The frame whose origin is approached, read at the same second. */
    toward: Of;
  }
}
