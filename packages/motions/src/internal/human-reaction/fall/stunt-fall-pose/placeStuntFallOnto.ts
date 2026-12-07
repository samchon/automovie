import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Rest a posture with its hips over a surface point and its lowest bone on it.
 *
 * @param posture The posture.
 * @param surface The surface point under the hips, world metres.
 * @param offset The posture's hips offset from its root (`offset`).
 * @param low The posture's lowest bone above its root (`lowest`).
 * @returns The posture moved.
 */
export function placeStuntFallOnto(
  posture: IAutoMovieMotionHumanPosture,
  surface: IAutoMovieVector3,
  offset: IAutoMovieVector3,
  low: number,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    root: {
      x: surface.x - offset.x,
      y: surface.y - low,
      z: surface.z - offset.z,
    },
  };
}
