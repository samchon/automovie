import type {
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieGeometryChainFitOperations as Fit } from "../../../motion/chain/AutoMovieGeometryChainFitOperations";

/** Read geometric rest frames through the rig's original reader. */
export function preparedSkeletonRest(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
): IAutoMovieResolvedBone[] {
  const own: Fit.IPreparedRigReaders = rig as Fit.IPreparedRigReaders;
  if (own.owner !== own)
    throw new Error("Expected an engine-prepared skeleton rig");
  return own.rests({ skeleton: "", root: null, joints: [] });
}
