import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { buildMotionTrajectoryLegs } from "./buildMotionTrajectoryLegs";
import { catchTrajectory } from "./catchTrajectory";

/** Plan the laid legs and report the first typed refusal. */
export function planMotionTrajectoryLegs(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IResult {
  return catchTrajectory((): IAutoMovieMotionTrajectory.IPlan =>
    buildMotionTrajectoryLegs(trajectory),
  );
}
