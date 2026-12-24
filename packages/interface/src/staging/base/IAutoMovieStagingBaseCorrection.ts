import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** What a correction of a base may move, how dearly and how long. */
export interface IAutoMovieStagingBaseCorrection {
  /**
   * Coordinates that may leave the base. Absent, all that the statements connect to
   * what does not hold and that nothing else places. A miss that these alone cannot
   * mend is reported and moves no other coordinate.
   */
  readonly by?: readonly IAutoMovieCoordinateReference[];

  /**
   * Whether the root may leave the base. Absent, a root that the base states stays
   * and one that it leaves open is free.
   */
  readonly root?: boolean;

  /**
   * How dearly a coordinate leaves the base. All that are not listed cost the same: a
   * turn by its angle, and a slide or a shift of the root by its length over the reach
   * of the body. A turn that several joints share counts as one, however many share it.
   * The `comfort` of the rig counts only for coordinates that no base states.
   */
  readonly costs?: readonly IAutoMovieStagingBaseCorrection.ICost[];

  /**
   * Seconds before and after the moments that do not hold over which a correction may
   * grow and fade. Absent, the time in which the slowest coordinate that may move could
   * cross its whole range within the limits of the rig, and no further than the last
   * target, or begin or end of a contact, that the base meets, and the same behind it.
   * A contact that lasts is no such moment. So a body that rests for long does not creep
   * toward what comes. It is never shorter than the speeds and accelerations of the rig
   * allow. A long one changes the look of the base least.
   */
  readonly fade?: IAutoMovieStagingBaseCorrection.IFade;
}
export namespace IAutoMovieStagingBaseCorrection {
  /** The cost of one coordinate. */
  export interface ICost {
    /** The coordinate. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /**
     * Weight of its squared change, for each squared radian, or for each squared share
     * of the reach of the body. One that is not listed has 1.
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
