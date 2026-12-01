import type { IAutoMovieSkeletonPoseResolution } from "@automovie/interface";

/*
 * A rig as its preparation made it: `owner` is the rig itself and `admits` its
 * own map reader, so a copy of it or a replaced reader is told apart.
 */
export interface IPreparedRigReaders
  extends IAutoMovieSkeletonPoseResolution.IRig {
  owner?: IPreparedRigReaders;
  readonly admits: IAutoMovieSkeletonPoseResolution.IRig["resolveMap"];
}
