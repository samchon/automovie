import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/**
 * Each hand's primitives.
 */
export interface IKneelHands {
  /**
   * The hand's arm onto the thigh.
   * Parameter side: The hand.
   * Returns: The primitive.
   */
  hand: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPrimitive;

  /**
   * The hand opened onto the thigh.
   * Parameter side: The hand.
   * Returns: The primitive.
   */
  open: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPrimitive;
}
