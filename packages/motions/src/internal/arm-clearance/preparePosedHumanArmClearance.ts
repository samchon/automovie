import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IArmBones } from "./IArmBones";
import { armBones } from "./armBones";

/**
 * A pose with one arm's three joints replaced.
 * Parameter side: The arm.
 * Returns: The reader of the pose, every other joint as it was, at a pose and
 * the arm's joint angles.
 */
export function preparePosedHumanArmClearance(
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
) => IAutoMoviePose {
  const { upper, lower, hand }: IArmBones = armBones(side);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ): IAutoMoviePose => ({
    ...pose,
    joints: pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
        const angles: readonly [number, number, number] | undefined =
          joint.bone === upper
            ? arm.upper
            : joint.bone === lower
              ? arm.lower
              : joint.bone === hand
                ? arm.hand
                : undefined;
        return angles === undefined
          ? joint
          : {
              ...joint,
              flexion: angles[0],
              abduction: angles[1],
              twist: angles[2],
            };
      },
    ),
  });
}
