import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Sit with both legs folded to one side and hold for three seconds.
 */
export function floorSitSideways(
  context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.lieStill({
    ...context,
    params: { ...context.params, kind: "sitSide" },
  });
}
