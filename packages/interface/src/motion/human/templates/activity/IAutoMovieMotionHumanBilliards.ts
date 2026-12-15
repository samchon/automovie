import type { IAutoMovieMotionHumanPrecisionDeck } from "../interaction/IAutoMovieMotionHumanPrecisionDeck";

/** The input of the pocketed-ball reader (`AutoMovieMotionProp.pocketed`). */
export namespace IAutoMovieMotionHumanBilliards {
  /** The balls, the mouths and the baked shot. */
  export interface IReadPocketed {
    /**
     * The ball and target balls to credit, each one rigid sphere whose centre
     * of mass is its centre.
     */
    balls: readonly IAutoMovieMotionHumanPrecisionDeck.IRigid[];

    /** The table's pocket mouths at bed height. */
    pockets: readonly IAutoMovieMotionHumanPrecisionDeck.IPocket[];

    /** The baked shot. */
    result: IAutoMovieMotionHumanPrecisionDeck.IResult;
  }
}
