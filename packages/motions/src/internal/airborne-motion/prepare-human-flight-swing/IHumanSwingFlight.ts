import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrajectory as IRopeSwingTrajectoryTrajectory } from "../../rope/rope-swing-trajectory/ITrajectory";

/** Bound swing geometry, measured from the launch second. */
export interface IHumanSwingFlight {
  timing: IAutoMovieMotionHumanFlight.ISwung;
  trajectory: IRopeSwingTrajectoryTrajectory;
  releasePosition: IAutoMovieVector3;
  releaseVelocity: IAutoMovieVector3;
  entry: IAutoMovieMotionHumanPosture;
  hips: IAutoMovieVector3;
  anchor: IAutoMovieVector3;
  direction: IAutoMovieVector3;
  landing: IAutoMovieRigidTransform;
  standing: IAutoMovieMotionHumanPosture;
  standingHips: IAutoMovieVector3;
}
