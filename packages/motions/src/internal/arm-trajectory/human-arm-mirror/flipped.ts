import type { IAutoMovieVector3 } from "@automovie/interface";

import { flip as humanArmMirrorFlip } from "./flip";

/**
 * A hull's points mirrored.
 * Parameter points: The points.
 * Returns: Their mirror images, a fresh array.
 */
export function flipped(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  return points.map(humanArmMirrorFlip);
}
