/**
 * Legs stepping in a wave from the hind pair to the front, published as the
 * `stride` cycle. The hindmost left foot lands at phase 0.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelStride {
  /** The leg wave. */
  readonly type: "stride";

  /** The film second the stride starts; its phase holds before. */
  readonly start: number;

  /** The film second it ends; its phase holds after. Unbounded when absent. */
  readonly end?: number;

  /**
   * Strides a second.
   *
   * @exclusiveMinimum 0
   */
  readonly frequency: number;

  /** Turns at `start`; 0 when absent. */
  readonly offset?: number;

  /**
   * The limb pairs, front to back. Each effector occurs once.
   *
   * @minItems 1
   */
  readonly pairs: readonly IAutoMovieMotionTravelStride.IPair[];

  /**
   * The share of a stride each foot is planted.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly duty: number;

  /**
   * The stride share each pair lands before the one ahead.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly lag: number;

  /**
   * The stride share the two sides are apart; 0.5 when absent.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly opposition?: number;
}

/** Limb pairs of {@link IAutoMovieMotionTravelStride}. */
export namespace IAutoMovieMotionTravelStride {
  /** The planting effectors of one pair; a missing side has no foot. */
  export interface IPair {
    /** The left foot. */
    readonly left?: string;

    /** The right foot. */
    readonly right?: string;
  }
}
