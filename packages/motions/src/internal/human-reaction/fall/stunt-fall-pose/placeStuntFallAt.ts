import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Place a posture with its hips at a point.
 * Parameter posture: The posture.
 * Parameter hips: The wanted hips, world metres.
 * Parameter offset: The posture's hips offset from its root.
 * Returns: The posture moved.
 */
export function placeStuntFallAt(
  posture: IAutoMovieMotionHumanPosture,
  hips: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  return { ...posture, root: AutoMovieEngineVector3.subtract(hips, offset) };
}
