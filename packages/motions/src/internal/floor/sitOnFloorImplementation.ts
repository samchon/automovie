import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Sit on the floor with both legs extended and hold for three seconds.
 */
export function sitOnFloorImplementation(
  context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.lieStill({
    ...context,
    params: { ...context.params, kind: "sitLong" },
  });
}
