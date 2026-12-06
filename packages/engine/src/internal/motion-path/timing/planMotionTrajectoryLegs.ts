import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { catchTrajectory } from "./catchTrajectory";
import { buildMotionTrajectoryLegs } from "./buildMotionTrajectoryLegs";

/** Plan the laid legs and report the first typed refusal. */
export function planMotionTrajectoryLegs(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IResult {
  return catchTrajectory((): IAutoMovieMotionTrajectory.IPlan =>
    buildMotionTrajectoryLegs(trajectory),
  );
}
