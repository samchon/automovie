import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { prepareMinimumJerk } from "../keyframes/motion-sampling/prepareMinimumJerk";
import { stepPlannerAngle } from "./stepPlannerAngle";

export function prepareStepPlannerSwing(
  from: IAutoMovieStepPlanner.IPlacement,
  to: IAutoMovieStepPlanner.IPlacement,
  height: number,
  peakPitch: number = 0,
): (ratio: number) => IAutoMovieStepPlanner.IPlacement {
  if (height < 0)
    throw new Error("Invalid support swing placement or declared policy");
  const across: number = to.point[0] - from.point[0];
  const along: number = to.point[1] - from.point[1];
  const turn: number = stepPlannerAngle(to.yaw - from.yaw);
  const tilt: number = to.pitch - from.pitch;
  const smoother: (u: number) => number = prepareMinimumJerk().share;
  return (ratio) => {
    const u: number = Math.max(0, Math.min(1, ratio));
    const weight: number = smoother(u);
    const lift: number = Math.sin(Math.PI * u);
    return {
      point: [from.point[0] + across * weight, from.point[1] + along * weight],
      yaw: from.yaw + turn * weight,
      pitch: from.pitch + tilt * weight + peakPitch * lift,
      clearance: height * lift,
    };
  };
}
