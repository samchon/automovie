import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import type { IPoseFrameReaders } from "./IPoseFrameReaders";
type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedPoseBoneReaders } from "./IPreparedPoseBoneReaders";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { prepareReadPoseFrameBones } from "./prepareReadPoseFrameBones";

/** Compose admitted articulations and return fresh bone records. */
export function prepareReadPreparedPoseBones(
  rig: IPreparedSkeletonRig,
  demand: IPreparedPoseDemand,
): IPreparedPoseBoneReaders {
  const compose: (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ) => IPoseFrames = prepareComposePreparedPose(rig, demand.closure);
  const read: IPoseFrameReaders = prepareReadPoseFrameBones(rig, demand);
  return {
    list: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBone[] => read.list(compose(articulations, root)),
    map: (
      articulations: Float64Array,
      root: IAutoMoviePose["root"],
    ): IAutoMovieResolvedBones => read.map(compose(articulations, root)),
  };
}
