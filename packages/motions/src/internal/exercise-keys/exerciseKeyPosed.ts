import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A key as a posture with its root at the origin.
 * Parameter key: The key.
 * Parameter yaw: The heading the exercise is entered on, degrees.
 * Returns: The posture.
 */
export function exerciseKeyPosed(
  key: IAutoMovieMotionHumanExerciseKey.IKey,
  yaw: number,
): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: yaw + key.yaw,
    pitch: key.pitch,
    roll: key.roll,
    joints: key.joints,
    limbs: {},
  };
}
