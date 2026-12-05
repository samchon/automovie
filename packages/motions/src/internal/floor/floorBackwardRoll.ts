import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Crouch, tuck and roll backward, then rise.
 */
export function floorBackwardRoll(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.roll({ ...context, params: { direction: "backward" } });
}
