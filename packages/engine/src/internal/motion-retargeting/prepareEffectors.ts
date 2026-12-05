import { IAutoMovieSkeleton, type IAutoMovieSkeletonTopology, AutoMovieHumanoidBone, IAutoMovieJointAxes, type IAutoMovieRestFrame, type IAutoMoviePose, type IAutoMovieResolvedBone } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import type { IContactPoint } from "./IContactPoint";

/**
 * Preserve complete raw admission, retaining only the owned positions this
 * contact pass reads.
 * Returns: The reader of the requested bones' positions at a pose, by bone index.
 */
export function prepareEffectors(
  skeleton: IAutoMovieSkeleton,
  topology: IAutoMovieSkeletonTopology,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  frames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  requested: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => (IContactPoint | undefined)[] {
  const resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      axes,
      frames,
      topology,
    );
  // The requested bones, by their indices.
  const wanted: boolean[] = [];
  for (const bone of requested) wanted[AutoMovieEngineBoneIndex[bone]] = true;
  return (pose: IAutoMoviePose): (IContactPoint | undefined)[] => {
    const points: (IContactPoint | undefined)[] = [];
    for (const bone of resolvePose(pose)) {
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      if (wanted[index] === true)
        points[index] = { worldPosition: bone.worldPosition };
    }
    return points;
  };
}
