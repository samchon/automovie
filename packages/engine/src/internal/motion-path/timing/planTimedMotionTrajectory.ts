import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { catchTrajectory } from "./catchTrajectory";
import { buildTimedMotionTrajectory } from "./buildTimedMotionTrajectory";

/** Plan timed samples and report the first typed refusal. */
export function planTimedMotionTrajectory(
  samples: readonly IAutoMovieMotionTrajectory.ISample[],
): IAutoMovieMotionTrajectory.IResult {
  return catchTrajectory((): IAutoMovieMotionTrajectory.IPlan =>
    buildTimedMotionTrajectory(samples),
  );
}
