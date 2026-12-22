import type { IAutoMovieHumanTrunkNeckSeat } from "../head/IAutoMovieHumanTrunkNeckSeat";
import type { IAutoMovieHumanTrunkInputs } from "./IAutoMovieHumanTrunkInputs";

/**
 * Type contracts exchanged by AutoMovieHumanTrunkSolver; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanTrunkSolver {
  /** The fixed inputs of a solve. */
  export interface IFixed {
    /** The person's tapes, paths and controls in calibration millimetres. */
    inputs: IAutoMovieHumanTrunkInputs;

    /** Stature in calibration millimetres. */
    stature: number;

    /** Height of the crotch ring, mm. */
    crotch: number;

    /** Where the neck meets the trunk. */
    neckSeat: IAutoMovieHumanTrunkNeckSeat.ISeat;

    /**
     * The thigh tape, mm, for the groin width; absent, the width follows
     * the buttock's.
     */
    thigh?: number;

    /** The crotch ring's half girth over the thigh tape, as the leg reports it. */
    groinRatio?: number;
  }
}
