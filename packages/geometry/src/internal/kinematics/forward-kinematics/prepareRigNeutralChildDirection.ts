import type {
  AutoMovieHumanoidBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieGeometryChainFitOperations as Fit } from "../../../motion/chain/AutoMovieGeometryChainFitOperations";

/**
 * Bind a direct child's neutral displacement on a rig's own original readers.
 *
 * A copied or rewired reader has no captured table to bind, so it reads none.
 */
export function prepareRigNeutralChildDirection(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
  joint: AutoMovieHumanoidBone,
  child: AutoMovieHumanoidBone,
): Fit.NeutralChildDirection | undefined {
  const own: Fit.IPreparedRigReaders = rig as Fit.IPreparedRigReaders;
  return own.owner === own &&
    own.resolveMap === own.admits &&
    own.prepareBones === own.demand
    ? own.childDirection(joint, child)
    : undefined;
}
