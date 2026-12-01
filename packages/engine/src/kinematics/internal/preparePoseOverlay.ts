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
import { admitPreparedJoints } from "./admitPreparedJoints";
import { indexResolvedBones } from "./indexResolvedBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { readPreparedPoseBones } from "./readPreparedPoseBones";

/*
 * Admit one fixed source and its root once, for queries that append edits to
 * it: a bone the edits do not name keeps the source's articulation.
 */
export function preparePoseOverlay(
  rig: IPreparedSkeletonRig,
  source: IAutoMoviePose,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IOverlayReader {
  const baseline: Float64Array = admitPreparedJoints(rig, source.joints);
  const root: IAutoMoviePose["root"] =
    source.root === null
      ? null
      : {
          ...source.root,
          translation: { ...source.root.translation },
          rotation: { ...source.root.rotation },
        };
  const bound: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  function read(
    edits: readonly IAutoMovieJointPose[],
    names?: readonly AutoMovieHumanoidBone[],
  ): IAutoMovieResolvedBone[] {
    const articulations: Float64Array = admitPreparedJoints(
      rig,
      edits,
      baseline,
    );
    return readPreparedPoseBones(
      rig,
      names === undefined ? bound : preparePoseDemand(rig, names),
      articulations,
      root,
    );
  }
  return {
    resolve: read,
    resolveMap: (
      edits: readonly IAutoMovieJointPose[],
      names?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBones => indexResolvedBones(read(edits, names)),
  };
}
