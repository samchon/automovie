import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** What a correction of a base may move, how dearly and how long. */
export interface IAutoMovieStagingBaseCorrection {
  /**
   * Coordinates that may leave the base. Absent, all that change what does not
   * hold. A miss that these alone cannot mend is reported and moves no other
   * coordinate.
   */
  readonly by?: readonly IAutoMovieCoordinateReference[];

  /** Whether the root may leave the base. Absent, it may. */
  readonly root?: boolean;

  /**
   * How dearly a coordinate leaves the base. One that is not listed costs as
   * much as its stiffness in the rig. When no coordinate of the body states a
   * stiffness, each costs the inertia that it moves. A body with neither is
   * refused.
   */
  readonly costs?: readonly IAutoMovieStagingBaseCorrection.ICost[];

  /**
   * Seconds before and after the moments that do not hold over which a
   * correction may grow and fade. Absent, the least that the speeds and
   * accelerations of the rig allow. A rig without these limits is refused then.
   */
  readonly fade?: IAutoMovieStagingBaseCorrection.IFade;
}
export namespace IAutoMovieStagingBaseCorrection {
  /** The cost of one coordinate. */
  export interface ICost {
    /** The coordinate. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Weight of its squared change, in the unit of a stiffness: newton metres
     * per radian or newtons per metre.
     *
     * @exclusiveMinimum 0
     */
    readonly cost: number;
  }

  /** Time around what does not hold. */
  export interface IFade {
    /**
     * Seconds before it.
     *
     * @minimum 0
     */
    readonly before: number;

    /**
     * Seconds after it.
     *
     * @minimum 0
     */
    readonly after: number;
  }
}
