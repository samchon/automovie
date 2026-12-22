import type { IAutoMovieJointPose, IAutoMovieQuaternion, IAutoMovieResolvedBones } from "@automovie/interface";

/** A body on the floor before its place is known. */
export interface IFloorPosture {
  rotation: IAutoMovieQuaternion;
  joints: readonly IAutoMovieJointPose[];

  /** The bones in the root's frame. */
  bones: IAutoMovieResolvedBones;
}
