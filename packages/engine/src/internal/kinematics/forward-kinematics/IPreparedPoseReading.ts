import type { IAutoMovieSkeletonPoseResolution } from "@automovie/interface";

import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/** Retain the reading's original identity for rig ownership checks. */
export interface IPreparedPoseReading
  extends IAutoMovieSkeletonPoseResolution.IReading {
  readonly owner: IPreparedPoseReading;
  readonly rig: IPreparedSkeletonRig;
}
