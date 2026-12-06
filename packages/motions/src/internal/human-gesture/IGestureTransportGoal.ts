import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGestureStroke,
} from "@automovie/interface";

/**
 * A moving hand's stroke goal, by its side.
 */
export interface IGestureTransportGoal {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The hand's goal on the stroke. */
  hand: IAutoMovieMotionHumanGestureStroke.IHand;
}
