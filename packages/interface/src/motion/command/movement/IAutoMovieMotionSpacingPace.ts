import type { IAutoMovieMotionHumanAttributeEffects } from "../../human/law/IAutoMovieMotionHumanAttributeEffects";

/**
 * How fast the members of a group want to go: their gait's speed at their own
 * leg length, varied from person to person.
 */
export interface IAutoMovieMotionSpacingPace {
  /** The gait whose normal speed they vary. */
  readonly gait: "walk" | "run";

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
     * The least share of the gait's speed a draw may give.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly least: number;
  }
}
