import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import type { FightStepDirection } from "./FightStepDirection";

/** The foot on the side of the way, which leaves first. */
export function nearFoot(
  lead: AutoMovieHumanSide,
  direction: FightStepDirection,
): AutoMovieHumanSide {
  if (direction === "forward") return lead;
  return direction === "back"
    ? AutoMovieMotionHumanSide.other(lead)
    : direction;
}
