/**
 * A load held while travelling, with the speeds people were measured to choose
 * under loads.
 *
 * The travel keeps its own pace times the ratio of the measured speed at this
 * load to the one without a load. The speed is linear between two measured loads
 * and keeps the last measured one beyond them.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanTravelLoad {
  /**
   * The load's mass as a share of the body's.
   *
   * @minimum 0
   */
  share: number;

  /**
   * The measured speeds in order of rising load, the first without a load.
   *
   * @minItems 2
   */
  speeds: readonly IAutoMovieMotionHumanTravelLoad.ISpeed[];
}

/** The measurements a loaded travel reads. */
export namespace IAutoMovieMotionHumanTravelLoad {
  /** The speed chosen under one load. */
  export interface ISpeed {
    /**
     * The load's mass as a share of the body's.
     *
     * @minimum 0
     */
    share: number;

    /**
     * The self-selected speed, kilometres per hour.
     *
     * @exclusiveMinimum 0
     */
    speed: number;
  }
}
