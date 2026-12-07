import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * Translate the pelvis vertically without reauthoring any world IK targets.
 */
export function translate(
  posture: IAutoMovieMotionHumanPosture,
  offset: number,
): IAutoMovieMotionHumanPosture {
  return offset === 0
    ? posture
    : { ...posture, root: { ...posture.root, y: posture.root.y + offset } };
}
