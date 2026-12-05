import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Lie down and hold the selected posture for three seconds.
 */
export function floorLieStill(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanLieDown.IParams, "hold">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.lieDown({ ...context, params: { ...context.params, hold: 3 } });
}
