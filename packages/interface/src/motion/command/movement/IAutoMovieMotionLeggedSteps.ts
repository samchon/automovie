/**
 * A repeated order of support transfers sharing the entry interval.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionLeggedSteps {
  readonly type: "steps";
  /** All standing effectors in support order. */
  readonly limbs: readonly string[];
  /**
   * Mid-swing height above landing in metres.
   *
   * @minimum 0
   */
  readonly lift: number;
  /**
   * Groups that lift and land together, in transfer order.
   *
   * @minItems 1
   */
  readonly sequence: readonly IAutoMovieMotionLeggedSteps.ITransfer[];
  /**
   * Number of complete sequences.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly count: number;
  readonly stride: IAutoMovieMotionLeggedSteps.IStride;
}

export namespace IAutoMovieMotionLeggedSteps {
  /** One simultaneous transfer. */
  export interface ITransfer {
    /** Named effectors leaving support together. */
    readonly limbs: readonly string[];
    /** Trunk pitch at mid-swing in degrees. */
    readonly pitch?: number;
  }

  /** Travel per sequence in standing metres, positive left and forward. */
  export interface IStride {
    readonly x: number;
    readonly z: number;
  }
}
