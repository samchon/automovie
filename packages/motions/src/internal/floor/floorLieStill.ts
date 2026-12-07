import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorLieDown } from "./floorLieDown";

/**
 * Lie down and hold the selected posture for three seconds.
 */
export function floorLieStill(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanLieDown.IParams, "hold">>,
): IAutoMovieMotionHumanPrepared {
  return floorLieDown({ ...context, params: { ...context.params, hold: 3 } });
}
