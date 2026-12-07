import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The greater of a miss and one sole's, its height above the floor and its
 * distance from its footprint.
 */
export function jumpAbsorptionMissed(
  miss: number,
  sole: readonly IAutoMovieMotionHumanFoot.ISocket[],
  targets: readonly IAutoMovieVector3[],
): number {
  return sole.reduce(
    (most: number, { point }, i: number): number =>
      Math.max(
        most,
        Math.abs(point.y),
        AutoMovieEngineVector3.distance(point, targets[i]!),
      ),
    miss,
  );
}
