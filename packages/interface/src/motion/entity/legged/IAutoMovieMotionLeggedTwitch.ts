import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A local twitch of the skin under a touch, such as a landing fly. The skin
 * slides over the body and returns; no joint moves.
 */
export interface IAutoMovieMotionLeggedTwitch {
  /** Where the skin is touched. */
  readonly at: IAutoMovieMotionFrameTarget;

  /** Metres along the skin from the touch to the twitch's middle. */
  readonly offset: {
    /** Toward the belly. */
    readonly down: number;

    /** Toward the head, negative toward the tail. */
    readonly forward: number;
  };

  /** The film second of the touch. */
  readonly start: number;

  /**
   * Seconds from the touch until the skin has slid furthest, less than
   * `duration`.
   *
   * @exclusiveMinimum 0
   */
  readonly rise: number;

  /**
   * Seconds from the touch until the skin lies still.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /**
   * Metres the skin slides at the twitch's middle.
   *
   * @exclusiveMinimum 0
   */
  readonly amplitude: number;
}
