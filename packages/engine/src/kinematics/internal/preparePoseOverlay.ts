import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/*
 * Admit one fixed source and its root once, for queries that append edits to
 * it: a bone the edits do not name keeps the source's articulation.
 */
export function preparePoseOverlay(
  rig: IPreparedSkeletonRig,
  source: IAutoMoviePose,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IOverlayReader {
  const admit: (joints: readonly IAutoMovieJointPose[]) => Float64Array =
    prepareAdmitPreparedJoints(
      rig,
      prepareAdmitPreparedJoints(rig)(source.joints),
    );
  const root: IAutoMoviePose["root"] =
    source.root === null
      ? null
      : {
          ...source.root,
          translation: { ...source.root.translation },
          rotation: { ...source.root.rotation },
        };
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const bound: prepareReadPreparedPoseBones.IReaders =
    prepareReadPreparedPoseBones(rig, demand);
  return {
    resolve: (
      edits: readonly IAutoMovieJointPose[],
    ): IAutoMovieResolvedBone[] => bound.list(admit(edits), root),
    resolveMap: (
      edits: readonly IAutoMovieJointPose[],
    ): IAutoMovieResolvedBones => bound.map(admit(edits), root),
  };
}
