import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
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
  return {
    ...prepareReadPreparedPoseBones.pose(rig, demand),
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
