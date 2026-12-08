import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { buildTimedMotionTrajectory } from "./buildTimedMotionTrajectory";
import { catchTrajectory } from "./catchTrajectory";

/** Plan timed samples and report the first typed refusal. */
export function planTimedMotionTrajectory(
  samples: readonly IAutoMovieMotionTrajectory.ISample[],
): IAutoMovieMotionTrajectory.IResult {
  return catchTrajectory((): IAutoMovieMotionTrajectory.IPlan =>
    buildTimedMotionTrajectory(samples),
  );
}
