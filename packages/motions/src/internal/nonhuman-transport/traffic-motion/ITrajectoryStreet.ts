import type { AutoMovieCoreMotionTraffic } from "@automovie/core";

import type { ITrajectoryLane } from "./ITrajectoryLane";

/** A street with traffic entering and leaving on the film clock. */
export interface ITrajectoryStreet extends Omit<
  AutoMovieCoreMotionTraffic.IProps,
  "lanes"
> {
  /** Centreline trajectories and lane connections. */
  lanes: readonly ITrajectoryLane[];
}
