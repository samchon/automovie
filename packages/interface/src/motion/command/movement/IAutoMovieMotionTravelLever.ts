/**
 * A beam let go at rest and turned about its axle by its own weight and the
 * masses at its ends. It publishes `release` where it is let go and `launch`
 * where the load leaves it.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelLever {
  /** The falling beam. */
  readonly type: "lever";

  /** The revolute link of the beam. */
  readonly link: string;

  /** The film second it is let go. */
  readonly start: number;

  /** The arm from the axle to the load, metres and kilograms. */
  readonly long: IAutoMovieMotionTravelLever.IArm;

  /** The arm from the axle to the driving weight, metres and kilograms. */
  readonly short: IAutoMovieMotionTravelLever.IArm;

  /**
   * The beam's own mass, kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /** The long arm's angle below level where it is let go, degrees. */
  readonly cocked: number;

  /** Its angle above level where the load leaves, degrees. */
  readonly release: number;
}

/** Arms of {@link IAutoMovieMotionTravelLever}. */
export namespace IAutoMovieMotionTravelLever {
  /** One side of the beam and what hangs at its end. */
  export interface IArm {
    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly load: number;
  }
}
