import type {
  AutoMovieHumanoidBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedRigReaders } from "./IPreparedRigReaders";
import type { NeutralChildDirection } from "./NeutralChildDirection";

/**
 * Bind a direct child's neutral displacement on a rig's own original readers.
 *
 * A copied or rewired reader has no captured table to bind, so it reads none.
 */
export function prepareRigNeutralChildDirection(
  rig: IAutoMovieSkeletonPoseResolution.IRig,
  joint: AutoMovieHumanoidBone,
  child: AutoMovieHumanoidBone,
): NeutralChildDirection | undefined {
  const own: IPreparedRigReaders = rig as IPreparedRigReaders;
  return own.owner === own &&
    own.resolveMap === own.admits &&
    own.prepareBones === own.demand
    ? own.childDirection(joint, child)
    : undefined;
}
