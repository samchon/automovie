import type { AutoMovieCoreMotionTraffic } from "@automovie/core";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/** A lane built from the route of an existing trajectory. */
export interface ITrajectoryLane extends Omit<
  AutoMovieCoreMotionTraffic.ILane,
  "path"
> {
  /** Its centreline in the direction of travel. Its original timing is unused. */
  trajectory: IAutoMovieMotionTrajectory.IPlan;
}
