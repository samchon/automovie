import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/*
 * Fix the requested bones of a rig once, for complete poses and for readings
 * the rig itself made.
 */
export function preparePoseBones(
  rig: IPreparedSkeletonRig,
  requested: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IBoneDemand {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const admit: (joints: readonly IAutoMovieJointPose[]) => Float64Array =
    prepareAdmitPreparedJoints(rig, demand.needed);
  const readers: prepareReadPreparedPoseBones.IReaders =
    prepareReadPreparedPoseBones(rig, demand);
  return {
    resolve: (pose: IAutoMoviePose): IAutoMovieResolvedBone[] =>
      readers.list(admit(pose.joints), pose.root),
    map: (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
      readers.map(admit(pose.joints), pose.root),
    read: (
      reading: IAutoMovieSkeletonPoseResolution.IReading,
    ): IAutoMovieResolvedBones => {
      const own: IPreparedPoseReading = reading as IPreparedPoseReading;
      if (own.owner !== own || own.rig !== rig)
        throw new Error("The prepared bone demand needs its own rig reading");
      const bones: (IAutoMovieResolvedBone | undefined)[] = [];
      for (const row of demand.rows) bones[rig.bones[row]!] = own.bone(row);
      return bones;
    },
  };
}
