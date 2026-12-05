import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Sit cross-legged on the floor and hold for three seconds.
 */
export function floorSitCrossLegged(
  context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.lieStill({
    ...context,
    params: { ...context.params, kind: "sitCrossed" },
  });
}
