import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { actBySide } from "../guard-pose/actBySide";
import { DANCE_FOOT } from "./DANCE_FOOT";

/** State an operation for the named foot, or for the dancer's preferred one. */
export function actOnFoot<Instant extends string>(
  side: AutoMovieHumanSide | undefined,
  act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieMotionHumanOperand<Instant> {
  return side === undefined ? actBySide(DANCE_FOOT, act) : act(side);
}
