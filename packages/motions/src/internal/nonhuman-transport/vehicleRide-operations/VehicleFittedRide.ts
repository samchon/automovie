import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { ISupport } from "./ISupport";

/** A body fitted on a surface at a trajectory state and time. */
export type VehicleFittedRide = (
  state: IAutoMovieMotionTrajectory.IState,
  t: number,
) => ISupport;
