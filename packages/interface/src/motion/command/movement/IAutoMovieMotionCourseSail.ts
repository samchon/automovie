import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A hull that sails at the speed, leeway, heel and trim the wind gives it.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionCourseSail {
  /** Sailing. */
  readonly type: "sail";

  /** The hull. */
  readonly hull: IAutoMovieMotionCourseSail.IHull;

  /**
   * The sails.
   *
   * @minItems 1
   */
  readonly sails: readonly IAutoMovieMotionCourseSail.ISail[];

  /** The true wind, world metres per second, along the way it blows. */
  readonly wind: IAutoMovieVector3;

  /** Degrees about +Y from +Z toward +X. */
  readonly heading: number;

  /** The still frame the run starts from and is laid out in; the world when absent. */
  readonly placement?: IAutoMovieRigidTransform;

  /**
   * The hinge that carries the boom, turning about the hull's +Y. Absent to
   * leave the boom undrawn.
   */
  readonly boom?: string;

  /** Water density, kilograms per cubic metre; fresh when absent. */
  readonly density?: number;

  /** A tack or a jibe to another heading; none when absent. */
  readonly turn?: IAutoMovieMotionCourseSail.ITurn;
}

/** Hull, sails and turn of {@link IAutoMovieMotionCourseSail}. */
export namespace IAutoMovieMotionCourseSail {
  /** One sail. */
  export interface ISail {
    /**
     * Square metres.
     *
     * @exclusiveMinimum 0
     */
    readonly area: number;

    /**
     * Centre of effort above the waterline, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;

    /** Least angle to the wind it draws at, degrees; 25 when absent. */
    readonly luff?: number;
  }

  /** A sailing hull. */
  export interface IHull {
    /**
     * Displaced mass, kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly mass: number;

    /**
     * Waterline length, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Waterline beam, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly beam: number;

    /**
     * Wetted area, square metres.
     *
     * @exclusiveMinimum 0
     */
    readonly wetted: number;

    /**
     * Metacentric height, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly metacentre: number;

    /**
     * Keel area, square metres.
     *
     * @exclusiveMinimum 0
     */
    readonly keel: number;

    /**
     * Keel centre below the waterline, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /**
     * The heel it capsizes past, degrees.
     *
     * @minimum 0
     * @maximum 180
     */
    readonly vanishing: number;
  }

  /** A turn through the wind. The boom crosses as the sail fills again. */
  export interface ITurn {
    /** The heading after it, degrees. */
    readonly heading: number;

    /** The film second the helm goes over. */
    readonly start: number;

    /**
     * Turning speed, degrees per second.
     *
     * @exclusiveMinimum 0
     */
    readonly rate: number;

    /**
     * Greatest change of turning speed, degrees per second squared.
     *
     * @exclusiveMinimum 0
     */
    readonly acceleration: number;
  }
}
