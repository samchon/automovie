import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorRoll } from "./floorRoll";

/**
 * Crouch, tuck and roll backward, then rise.
 */
export function floorBackwardRoll(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  return floorRoll({ ...context, params: { direction: "backward" } });
}
