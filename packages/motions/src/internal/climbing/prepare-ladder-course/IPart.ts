import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanClimbLadder,
} from "@automovie/interface";

/**
 * A limb, its side, and whether it is a hand.
 */
export interface IPart {
  limb: IAutoMovieMotionHumanClimbLadder.Limb;
  side: AutoMovieHumanSide;
  hand: boolean;
}
