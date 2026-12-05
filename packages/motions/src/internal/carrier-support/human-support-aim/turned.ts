import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The trunk's turn on the pelvis a posture holds, degrees, positive toward
 * the performer's left: the pelvis's, the spine's and the chest's twists.
 */
export function turned(joints: IAutoMovieMotionHumanPosture["joints"]): number {
  return (
    (joints.hips?.[2] ?? 0) +
    (joints.spine?.[2] ?? 0) +
    (joints.chest?.[2] ?? 0)
  );
}
