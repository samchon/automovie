import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPreference } from "./graspPreference";

export function graspPlacement(
  turn: number,
  tilt: number,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): IHumanGraspPlacement {
  return {
    turn,
    tilt,
    wrist,
    preference: graspPreference(turn, tilt),
  };
}
