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
import { prepareAdmitPreparedJoints } from "./admitPreparedJoints";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./readPreparedPoseBones";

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
  function readersOf(
    names?: readonly AutoMovieHumanoidBone[],
  ): prepareReadPreparedPoseBones.IReaders {
    const demand: IPreparedPoseDemand = preparePoseDemand(rig, names);
    return prepareReadPreparedPoseBones(rig, demand);
  }
  const bound: prepareReadPreparedPoseBones.IReaders = readersOf(requested);
  return {
    resolve: (
      edits: readonly IAutoMovieJointPose[],
      names?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBone[] => {
      const articulations: Float64Array = admit(edits);
      return (names === undefined ? bound : readersOf(names)).list(
        articulations,
        root,
      );
    },
    resolveMap: (
      edits: readonly IAutoMovieJointPose[],
      names?: readonly AutoMovieHumanoidBone[],
    ): IAutoMovieResolvedBones => {
      const articulations: Float64Array = admit(edits);
      return (names === undefined ? bound : readersOf(names)).map(
        articulations,
        root,
      );
    },
  };
}
