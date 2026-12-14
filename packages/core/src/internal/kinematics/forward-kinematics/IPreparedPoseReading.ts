import type {
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/** Retain the reading's original identity for rig ownership checks. */
export interface IPreparedPoseReading
  extends IAutoMovieSkeletonPoseResolution.IReading {
  readonly owner: IPreparedPoseReading;
  readonly rig: IPreparedSkeletonRig;
  select(demand: IPreparedPoseDemand): IAutoMovieResolvedBones;
}
