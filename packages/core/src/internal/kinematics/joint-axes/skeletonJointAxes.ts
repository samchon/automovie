import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { NO_JOINT_AXES } from "./NO_JOINT_AXES";

/**
 * Merge the axes a skeleton's bones declare over a host table.
 *
 * @param skeleton Rig whose bones may declare axes.
 * @param jointAxes Host table for the bones that declare none.
 * @returns The host table itself when no bone declares axes, the empty table
 *   when it is also omitted, and otherwise a new table the caller owns.
 */
export function skeletonJointAxes(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> {
  const declared: readonly IAutoMovieBone[] = skeleton.bones.filter(
    (bone: IAutoMovieBone): boolean => bone.axes !== undefined,
  );
  return declared.length === 0
    ? (jointAxes ?? NO_JOINT_AXES)
    : {
        ...jointAxes,
        ...Object.fromEntries(
          declared.map(
            (bone: IAutoMovieBone): [string, IAutoMovieJointAxes] => [
              bone.bone,
              bone.axes!,
            ],
          ),
        ),
      };
}
