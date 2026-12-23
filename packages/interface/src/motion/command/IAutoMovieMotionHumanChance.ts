import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";

/**
 * Whether something happens in one occurrence, such as a percussion cap that
 * fails. The compiler draws it once from the seed.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export type IAutoMovieMotionHumanChance =
  | IAutoMovieMotionHumanChance.IRate
  | IAutoMovieMotionHumanChance.IDrawn;

/** The variants of {@link IAutoMovieMotionHumanChance}. */
export namespace IAutoMovieMotionHumanChance {
  /** It happens at a rate, drawn for each occurrence. */
  export interface IRate {
    /** The variant's tag. */
    readonly type: "rate";

    /** The key of the draw. */
    readonly key: string;

    /**
     * The probability.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly rate: number;

    /** Where the rate comes from. */
    readonly source: IAutoMovieMotionHumanDefault.ISource;
  }

  /**
   * It happens to an exact number of a group, drawn without replacement. It
   * happens here when the performer is one of those drawn. Every member that
   * states the same draw sees the same choice.
   */
  export interface IDrawn {
    /** The variant's tag. */
    readonly type: "drawn";

    /** The key of the draw. */
    readonly key: string;

    /** The group's subjects. */
    readonly among: readonly string[];

    /**
     * How many of them it happens to, at most the group.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly count: number;

    /** The seed shared by the group. */
    readonly seed: string;
  }
}
