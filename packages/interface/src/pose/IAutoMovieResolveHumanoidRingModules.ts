import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One rest joint and the segment leaving it. One section of a module.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMovieResolveHumanoidRingModules {
  /** Horizontal calipers of the trunk or the head in the standing rest frame. */
  export interface ISection {
    /** Full transverse breadth in metres. */
    readonly breadth: number;
    /** Full sagittal depth in metres. */
    readonly depth: number;
    /** Height above the floor in metres when measured separately from the pivot. */
    readonly height?: number;
  }

  /** One rest joint and the segment leaving it. */
  export interface IBone {
    /** Joint identity. */
    bone: string;
    /** Parent identity, or null at the root. */
    parent: string | null;
    /** Rest joint centre, Human frame metres. */
    position: readonly [
      number,
      number,
      number,
    ];
    /** Leaf segment endpoint, metres; null when a child ends the segment. */
    tip:
      | readonly [number, number, number]
      | null;
    /**
     * Positive girth radius of the segment, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
    /**
     * Optional calipers at the pelvis, natural waist or chest, or of the head's
     * vault. The head keeps the girth of its `radius` and takes from the calipers
     * the share of its breadth in its length.
     */
    section?: ISection;
    /** Radius of the hand's wrist ring, shared with the forearm, metres. */
    wristRadius?: number;
    /** A point on the heel plane at the hallux tip's transverse station, metres. */
    heel?: readonly [number, number, number];
    /**
     * A foot's heel middle: the middle of the heel's breadth on its rear plane,
     * metres. Given with `heel`.
     */
    heelMiddle?: readonly [number, number, number];
    /**
     * A foot's heel breadth about {@link heelMiddle}, metres. Given with `heel`.
     *
     * @exclusiveMinimum 0
     */
    heelBreadth?: number;
    /**
     * A foot's ball middle: the middle of its breadth across the metatarsal
     * heads, metres. Given with `heel`.
     */
    ballMiddle?: readonly [number, number, number];
    /**
     * A foot's breadth across the metatarsal heads about {@link ballMiddle},
     * metres. Given with `heel`.
     *
     * @exclusiveMinimum 0
     */
    ballBreadth?: number;
  }

  /** One section of a module. */
  export interface IRing {
    /** Centre, Human frame metres. */
    centre: IAutoMovieVector3;
    /**
     * Half dimension along the ring plane's first in-plane axis, metres: the
     * module's, projected into the plane of a pitched ring.
     */
    depth: number;
    /** Half dimension along its second in-plane axis, metres. */
    breadth: number;
    /**
     * The ring's points, counter clockwise about the module axis, Human frame
     * metres.
     */
    points: IAutoMovieVector3[];
  }

  /** One rigid module. */
  export interface IModule {
    /** The joint whose segment this module is. */
    bone: string;
    /**
     * A nonzero normal to the ring planes, except a pitched ring's, as the
     * head's jaw ring, whose own plane leans off it. Its length need not be
     * one.
     */
    axis: IAutoMovieVector3;
    /**
     * The direction of the rings' breadth, or null for the default frame whose
     * depth axis is forward.
     */
    breadth: IAutoMovieVector3 | null;
    /** The stacked sections, first to last along the axis. */
    rings: IAutoMovieResolveHumanoidRingModules.IRing[];
    /** The point closing the last ring, or null for a flat end. */
    pole: IAutoMovieVector3 | null;
    /** The point closing the first ring, absent for a flat base. */
    basePole?: IAutoMovieVector3;
  }
}
