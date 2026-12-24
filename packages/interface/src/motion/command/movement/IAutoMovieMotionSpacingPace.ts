import type { IAutoMovieMotionHumanAttributeEffects } from "../../human/law/IAutoMovieMotionHumanAttributeEffects";

/**
 * How fast the members of a group want to go: one Froude number at their own leg
 * length, varied from person to person.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingPace {
  /**
   * The speed they vary, squared, over gravity and each member's hip height.
   *
   * @exclusiveMinimum 0
   */
  readonly froude: number;

  /** How desired speeds spread over people; every one wants the same when absent. */
  readonly spread?: IAutoMovieMotionSpacingPace.ISpread;

  /** What the members' attributes do to their speed; nothing when absent. */
  readonly effects?: IAutoMovieMotionHumanAttributeEffects;

  /** The seed of the draws. */
  readonly seed: string;
}

/** Named shapes of {@link IAutoMovieMotionSpacingPace}. */
export namespace IAutoMovieMotionSpacingPace {
  /** A normal spread of speeds, taken as `deviation` over `mean`. */
  export interface ISpread {
    /**
     * The measured standard deviation, metres per second.
     *
     * @minimum 0
     */
    readonly deviation: number;

    /**
     * The mean speed it was measured about, metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly mean: number;

    /**
     * The least share of that speed a draw may give.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly least: number;
  }
}
