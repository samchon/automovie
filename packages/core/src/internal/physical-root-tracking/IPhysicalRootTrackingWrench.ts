import type { IAutoMovieVector3 } from "@automovie/interface";

/** A force and torque on the root. */
export interface IPhysicalRootTrackingWrench {
  force: IAutoMovieVector3;
  torque: IAutoMovieVector3;
}
