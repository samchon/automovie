import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { actBySide } from "./actBySide";

/** State an operation for a named hand, or for the one a rule picks. */
export function actWithHand<Instant extends string>(
  hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieMotionHumanOperand<Instant> {
  return typeof hand === "string" ? act(hand) : actBySide(hand, act);
}
