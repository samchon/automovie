import type { IAutoMovieMotionMovementLeggedAct } from "./IAutoMovieMotionMovementLeggedAct";

/**
 * Alternate two postures over the hold, optionally advancing on landings.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionLeggedAlternating {
  readonly type: "alternating";
  readonly pair: readonly [
    IAutoMovieMotionMovementLeggedAct.IPose,
    IAutoMovieMotionMovementLeggedAct.IPose,
  ];
  /**
   * Number of repetitions.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly count: number;
  /** Stop at the first or second posture of the final pair, or the next first. */
  readonly finish: "first" | "second" | "nextFirst";
  /** Optional preparation halfway through the entry. */
  readonly gather?: IAutoMovieMotionMovementLeggedAct.IPose;
  readonly advance?: IAutoMovieMotionLeggedAlternating.IAdvance;
}

export namespace IAutoMovieMotionLeggedAlternating {
  /** Forward travel per completed pair and the effectors that accept it. */
  export interface IAdvance {
    /** Metres in the standing frame. */
    readonly length: number;
    /** Effectors placed at each landing. */
    readonly landing: readonly string[];
    /** Effectors placed at the final stand. */
    readonly end: readonly string[];
  }
}
