import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { EVERYDAY_LOOK } from "./EVERYDAY_LOOK";
import { declareDrawnLook } from "./declareDrawnLook";

/** Turn to a target, at once or after reacting to its cue, and dwell on it. */
export function everydayLook(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
): ReturnType<typeof EVERYDAY_LOOK> {
  const { clock, operation }: ReturnType<typeof declareDrawnLook> =
    declareDrawnLook(context.params);
  return EVERYDAY_LOOK(context, { timing: clock, operands: [operation] });
}
