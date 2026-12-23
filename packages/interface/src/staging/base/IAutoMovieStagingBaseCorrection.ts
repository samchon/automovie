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
   * How dearly a coordinate leaves the base. One that is not listed costs what
   * the `comfort` of the rig says of its change. When no coordinate of the body
   * states a comfort, all turns cost the same, and a slide or a shift of the root
   * costs that over the squared reach of the body. The report names what was so
   * assumed.
   */
  readonly costs?: readonly IAutoMovieStagingBaseCorrection.ICost[];

  /**
   * Seconds before and after the moments that do not hold over which a
   * correction may grow and fade. Absent, from the last moment at which the base rests
   * or something is held up to the one that does not hold, and the same behind it. It
   * is never shorter than the speeds and accelerations of the rig allow. A long one
   * changes the look of the base least.
   */
  readonly fade?: IAutoMovieStagingBaseCorrection.IFade;
}
export namespace IAutoMovieStagingBaseCorrection {
  /** The cost of one coordinate. */
  export interface ICost {
    /** The coordinate. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Weight of its squared change, for each squared radian or squared metre, on
     * the scale of the comfort of the rig.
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
