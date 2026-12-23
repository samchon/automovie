import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * What the ground under an animal's feet is, beyond its height: stretches that
 * give way under a loaded foot, poles a swinging foot clears and the extra
 * height its swing takes.
 *
 * The animal's feet land on the ground of the movement. A stretch that gives
 * way sinks a loaded foot by its stated depth and the swing rises by the same
 * depth, so the foot clears the displaced footing. A swinging foot lifts over a
 * pole where it crosses it. The gait keeps its footfalls.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieMotionLeggedFooting {
  /**
   * Stretches that give way under a loaded foot, in any order. Where they
   * overlap the deepest one holds. Firm everywhere else.
   */
  readonly yields?: readonly IAutoMovieMotionLeggedFooting.IYield[];

  /** Poles on the ground that a swinging foot clears, in any order. */
  readonly poles?: readonly IAutoMovieMotionLeggedFooting.IPole[];

  /**
   * Metres a swing rises above the gait's own lift, authored; none when absent.
   *
   * @minimum 0
   */
  readonly swingLift?: number;
}

/** Parts of {@link IAutoMovieMotionLeggedFooting}. */
export namespace IAutoMovieMotionLeggedFooting {
  /** A stretch of ground that gives way under a loaded foot. */
  export interface IYield {
    /** The footing's material. */
    readonly material: "sand" | "mud" | "bog" | "snow";

    /**
     * The stretch's lower and upper world `x`, metres, lower-closed and
     * upper-open.
     */
    readonly x: readonly [number, number];

    /**
     * The stretch's lower and upper world `z`, metres, lower-closed and
     * upper-open.
     */
    readonly z: readonly [number, number];

    /**
     * Metres a loaded foot's sole sinks below the surface.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /** Where the depth comes from: a citation, or `authored`. */
    readonly source: string;
  }

  /** A pole as a capsule between two points. */
  export interface IPole {
    /** The centre of its round start cap: world metres or a site. */
    readonly from: IAutoMovieVector3 | IAutoMovieMotionFrameTargetSite;

    /** The centre of its round end cap: world metres or a site. */
    readonly to: IAutoMovieVector3 | IAutoMovieMotionFrameTargetSite;

    /**
     * Its radius, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
  }
}
