import type {
  IAutoMoviePose,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedRigReaders } from "./IPreparedRigReaders";

/** Reuse joint admission only while the rig owns its original map reader. */
export function prepareAdmitPreparedSkeletonPoseSource(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
): (pose: IAutoMoviePose) => boolean {
  const own: IPreparedRigReaders = rig as IPreparedRigReaders;
  return (pose: IAutoMoviePose): boolean => {
    if (own.owner !== own || own.resolveMap !== own.admits) return false;
    own.admit(pose);
    return true;
  };
}
