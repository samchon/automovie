import {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  type IAutoMoviePose,
  type IAutoMovieResolvedBone,
  type IAutoMovieRestFrame,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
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
    prepareResolvePose(skeleton, axes, frames, topology, requested);
  return (pose: IAutoMoviePose): (IContactPoint | undefined)[] => {
    const points: (IContactPoint | undefined)[] = [];
    for (const bone of resolvePose(pose)) {
      const index: number = AutoMovieCoreBoneIndex[bone.bone];
      points[index] = { worldPosition: bone.worldPosition };
    }
    return points;
  };
}
