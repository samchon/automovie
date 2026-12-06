import type { IAutoMovieMotionHumanPrecisionDeck } from "@automovie/interface";

/**
 * A ball on the table and its sphere's radius, metres.
 */
export interface IRolling {
  ball: IAutoMovieMotionHumanPrecisionDeck.IRigid;
  radius: number;
}
