/**
 * A slide driven back by what leaves it and braked evenly to rest. It starts
 * with the momentum of the departing mass and publishes `fire` and
 * `recoilEnd`.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelRecoil {
  /** The recoiling slide. */
  readonly type: "recoil";

  /** The prismatic link whose value is the recoil. */
  readonly link: string;

  /** The film second of the shot. */
  readonly start: number;

  /**
   * Metres from battery to rest.
   *
   * @exclusiveMinimum 0
   */
  readonly travel: number;

  /**
   * The recoiling mass, kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /** The mass that leaves. */
  readonly shot: IAutoMovieMotionTravelRecoil.IShot;
}

/** What leaves an {@link IAutoMovieMotionTravelRecoil}. */
export namespace IAutoMovieMotionTravelRecoil {
  /** A departing mass and its speed. */
  export interface IShot {
    /**
     * Kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly mass: number;

    /**
     * Metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly speed: number;
  }
}
