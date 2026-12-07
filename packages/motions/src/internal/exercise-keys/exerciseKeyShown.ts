import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * The key of a displayed pose: every joint as the pose shows it, with no
 * tilt, turn or lift of its own, so a law that leaves the pose starts from
 * the body as it was shown, its stance and its feet, rather than from a
 * relaxed stand the cut would jump to.
 * Parameter pose: The displayed pose, an action's entry.
 * Returns: The key.
 */
export function exerciseKeyShown(
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const joints: IAutoMovieMotionHumanJoints.Angles = {};
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { pitch: 0, roll: 0, yaw: 0, lift: 0, joints };
}
