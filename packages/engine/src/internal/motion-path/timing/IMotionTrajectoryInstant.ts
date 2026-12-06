import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/** A published instant, and whether the entity leaves rest there. */
export interface IMotionTrajectoryInstant extends IAutoMovieMotionTrajectory.IPlanInstant {
  departs: boolean;
}
