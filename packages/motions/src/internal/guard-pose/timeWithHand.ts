import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/** State a phase's length for a named hand, or for the one a rule picks. */
export function timeWithHand(
  hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  length: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPhases.Length,
): IAutoMovieMotionHumanPhases.Length {
  return typeof hand === "string"
    ? length(hand)
    : {
        type: "sided",
        by: hand,
        left: length("left"),
        right: length("right"),
      };
}
