import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * What every vehicle variant shares: the readers a variant returns, the body
 * fitted on its surface, the sprung body, and the root's closed-form rate.
 */
/**
 * One vehicle variant's pose at a trajectory state, its cycles and instants.
 */
export interface IVehicleRide<Link extends string> {
  pose(
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
  ): IAutoMovieMotionPose<Link>;
  root?(
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
  ): IAutoMovieRigidTransform;
  cycles: IAutoMovieMotionCycle[];
  instants: IAutoMovieMotionEntityPlan.IInstant[];
  /** Whether the root is the trajectory's own placement, so its rate is closed. */
  analytic: boolean;
  /** Whether the pose holds once the trajectory ends. */
  settles: boolean;
}
