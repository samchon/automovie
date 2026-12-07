import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorLieStill } from "./floorLieStill";

/**
 * Sit cross-legged on the floor and hold for three seconds.
 */
export function floorSitCrossLegged(
  context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
): IAutoMovieMotionHumanPrepared {
  return floorLieStill({
    ...context,
    params: { ...context.params, kind: "sitCrossed" },
  });
}
