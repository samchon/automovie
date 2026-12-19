import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { bySide } from "./bySide";
import type { LayeredBySide } from "./LayeredBySide";
import { performLayered } from "./performLayered";

/**
 * Perform an action for a named side, or for the side a rule picks, which the
 * compiler reads as the action is entered.
 */
export function performSided<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  act: (side: AutoMovieHumanSide) => LayeredBySide<Instant>,
): ReturnType<typeof performLayered> {
  return performLayered<Instant>(context, bySide(side, act));
}
