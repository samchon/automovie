import type { IAutoMovieMotionHumanPrecisionDeck } from "./IAutoMovieMotionHumanPrecisionDeck";

/** The input of the toppled-pin reader (`AutoMovieMotionProp.toppled`). */
export namespace IAutoMovieMotionHumanBowling {
  /** The placed pins and the baked deck. */
  export interface IReadPinfall {
    /** The placed pins, each upright on its base with +Y along its axis. */
    pins: readonly IAutoMovieMotionHumanPrecisionDeck.IRigid[];

    /** The baked deck whose cache holds the pins. */
    result: IAutoMovieMotionHumanPrecisionDeck.IResult;
  }
}
