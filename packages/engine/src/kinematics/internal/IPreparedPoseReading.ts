import type { IAutoMovieSkeletonPoseResolution } from "@automovie/interface";

import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/*
 * A reading as its rig made it: `owner` is the reading itself, so a copy of it
 * is told apart.
 */
export interface IPreparedPoseReading
  extends IAutoMovieSkeletonPoseResolution.IReading {
  readonly owner: IPreparedPoseReading;
  readonly rig: IPreparedSkeletonRig;
}
