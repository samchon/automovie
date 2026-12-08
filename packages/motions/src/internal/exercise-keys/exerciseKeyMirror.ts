import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

/**
 * The same key on the other side.
 * Parameter key: The key.
 * Returns: Its mirror image.
 */
export function exerciseKeyMirror(
  key: IAutoMovieMotionHumanExerciseKey.IKey,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const joints: IAutoMovieMotionHumanJoints.Angles = {};
  for (const [bone, angles] of Object.entries(key.joints) as [
    AutoMovieHumanoidBone,
    readonly [number, number, number],
  ][])
    if (bone.startsWith("left"))
      joints[`right${bone.slice(4)}` as AutoMovieHumanoidBone] = angles;
    else if (bone.startsWith("right"))
      joints[`left${bone.slice(5)}` as AutoMovieHumanoidBone] = angles;
    else joints[bone] = [angles[0], -angles[1], -angles[2]];
  return { ...key, roll: -key.roll, yaw: -key.yaw, joints };
}
