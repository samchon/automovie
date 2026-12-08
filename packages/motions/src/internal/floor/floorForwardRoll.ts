import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorRoll } from "./floorRoll";

/**
 * Crouch, tuck and roll forward, then rise.
 */
export function floorForwardRoll(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  return floorRoll({ ...context, params: { direction: "forward" } });
}
