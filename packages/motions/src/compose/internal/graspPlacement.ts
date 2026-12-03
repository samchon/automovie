import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";

export function graspPlacement(
  turn: number,
  tilt: number,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): IHumanGraspPlacement {
  return {
    turn,
    tilt,
    wrist,
    preference: 0.01 * (Math.abs(turn) + Math.abs(tilt)),
  };
}
