import type {
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedRigReaders } from "./IPreparedRigReaders";

/** Read geometric rest frames through the rig's original reader. */
export function preparedSkeletonRest(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
): IAutoMovieResolvedBone[] {
  const own: IPreparedRigReaders = rig as IPreparedRigReaders;
  if (own.owner !== own)
    throw new Error("Expected an engine-prepared skeleton rig");
  return own.rests({ skeleton: "", root: null, joints: [] });
}
