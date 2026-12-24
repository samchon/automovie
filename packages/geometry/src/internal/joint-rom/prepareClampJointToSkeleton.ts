import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { refusedOnUse } from "../kinematics/joint-axes/refusedOnUse";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { swingTwistRangeFromAxes } from "../kinematics/swing-twist/swingTwistRangeFromAxes";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { BONE_NAMES } from "../skeleton-bones/BONE_NAMES";
import type { IPair } from "./IPair";
import { declareOwnedClamp } from "./declareOwnedClamp";
import { prepareConstraintPair } from "./prepareConstraintPair";

/**
 * Prepare the clamp of each joint into the range that its bone states.
 *
 * A bone without a range, and a joint that the skeleton lacks, pass unchanged.
 *
 * @param resolvedAxes Axes by which a range of swing and twist is read, instead
 *   of those the bones state. A bone with neither is read by the default basis.
 */
export function prepareClampJointToSkeleton(
  skeleton: IAutoMovieSkeleton,
  resolvedAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): IAutoMovieClampPose.IJoints {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    resolvedAxes ?? skeletonJointAxes(skeleton);
  // Each bone's range, its first record's.
  const ranges: (IAutoMovieJointConstraint | null | undefined)[] = [];
  for (const bone of skeleton.bones) {
    const index: number = BONE_INDEX[bone.bone];
    if (ranges[index] === undefined) ranges[index] = bone.constraint;
  }
  const pairs: readonly IPair[] = BONE_NAMES.map(
    (name: AutoMovieHumanoidBone, index: number): IPair => {
      const constraint: IAutoMovieJointConstraint | null = ranges[index] ?? null;
      return refusedOnUse<IPair>(
        constraint === null ||
          constraint.swingTwist === undefined ||
          constraint.swingTwist === null
          ? undefined
          : axes[name],
        "swingTwistRange axes",
        (): IPair =>
          prepareConstraintPair(
            name,
            constraint,
            (): IAutoMovieJointRotationFrame | undefined =>
              constraint === null ||
              constraint.swingTwist === undefined ||
              constraint.swingTwist === null
                ? undefined
                : swingTwistRangeFromAxes(axes[name] ?? DEFAULT_JOINT_AXES, constraint),
          ),
        (refuse: () => never): IPair => ({ joint: refuse, values: refuse }),
      );
    },
  );
  // The clamp carries its angle-taking form as its own member (`values`):
  // the same clamps read from a joint's bone and three clinical angles,
  // for a writer that has the angles, each returning the record the
  // record clamp returns for the record of those values (an unconstrained
  // bone's a fresh record of them, where the record clamp hands its input
  // back), on the same per-bone constraints and frames.
  const clamp: IAutoMovieClampPose.IJoints = Object.assign(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      pairs[BONE_INDEX[joint.bone]]!.joint(joint),
    {
      values: (
        bone: AutoMovieHumanoidBone,
        flexion: number | null,
        abduction: number | null,
        twist: number | null,
      ): IAutoMovieJointPose =>
        pairs[BONE_INDEX[bone]]!.values(
          bone,
          flexion,
          abduction,
          twist,
        ),
    },
  );
  return declareOwnedClamp(clamp, undefined);
}
