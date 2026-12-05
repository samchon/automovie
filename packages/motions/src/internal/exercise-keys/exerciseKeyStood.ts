import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

/**
 * A leg stood on a level foot under a pitched trunk: the shank leans forward
 * by `shank`, the knee bends by `knee`, and the hip takes what is left so the
 * thigh meets the pitched pelvis.
 * Parameter pitch: The whole body's forward tilt, degrees.
 * Parameter knee: Knee flexion, degrees.
 * Parameter shank: The shank's forward lean from the vertical, degrees.
 * Returns: The hip, knee and ankle angles.
 */
export function exerciseKeyStood(
  pitch: number,
  knee: number,
  shank: number,
): IAutoMovieMotionHumanExerciseKey.ILimb {
  return { hip: pitch + knee - shank, knee, ankle: shank };
}
