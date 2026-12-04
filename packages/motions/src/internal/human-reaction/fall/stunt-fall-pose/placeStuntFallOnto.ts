import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Rest a posture on a surface point: its hips over the point and its lowest
 * bone on the surface.
 * Parameter posture: The posture.
 * Parameter surface: The surface point under the hips, world metres.
 * Parameter offset: The posture's hips offset from its root (`offset`).
 * Parameter low: The posture's lowest bone above its root (`lowest`).
 * Returns: The posture moved.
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
