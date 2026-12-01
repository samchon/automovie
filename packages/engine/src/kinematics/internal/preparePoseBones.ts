import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { admitPreparedJoints } from "./admitPreparedJoints";
import { indexResolvedBones } from "./indexResolvedBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { readPreparedPoseBones } from "./readPreparedPoseBones";

/*
 * Fix the requested bones of a rig once, for complete poses and for readings
 * the rig itself made.
 */
export function preparePoseBones(
  rig: IPreparedSkeletonRig,
  requested: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.IBoneDemand {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  function resolve(pose: IAutoMoviePose): IAutoMovieResolvedBone[] {
    const articulations: Float64Array = admitPreparedJoints(rig, pose.joints);
    return readPreparedPoseBones(rig, demand, articulations, pose.root);
  }
  return {
    resolve,
    map: (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
      indexResolvedBones(resolve(pose)),
    read: (
      reading: IAutoMovieSkeletonPoseResolution.IReading,
    ): IAutoMovieResolvedBones => {
      const own: IPreparedPoseReading = reading as IPreparedPoseReading;
      if (own.owner !== own || own.rig !== rig)
        throw new Error("The prepared bone demand needs its own rig reading");
      return indexResolvedBones(
        demand.rows.map(
          (row: number): IAutoMovieResolvedBone => own.bone(row),
        ),
      );
    },
  };
}
