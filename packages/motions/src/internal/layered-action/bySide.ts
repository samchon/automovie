import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import type { ISided } from "./ISided";

/** An action for a named side, or for each side a rule can pick. */
export function bySide<Action>(
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  act: (side: AutoMovieHumanSide) => Action,
): Action | ISided<Action> {
  return typeof side === "string"
    ? act(side)
    : { by: side, left: act("left"), right: act("right") };
}
