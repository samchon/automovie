import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Crouch, tuck and roll forward, then rise.
 */
export function floorForwardRoll(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.roll({ ...context, params: { direction: "forward" } });
}
