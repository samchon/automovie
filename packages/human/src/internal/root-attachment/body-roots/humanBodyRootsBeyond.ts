import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { humanBodyRootsStation } from "./humanBodyRootsStation";

/**
 * Whether a chart point lies beyond a loop winding round the cap pole,
 * toward the pole (`toward` +1 for a top pole, -1 for a bottom one): its
 * station past the loop's station at its phase, interpolated between the
 * loop's samples ordered by phase.
 */
export function humanBodyRootsBeyond(
  loop: IAutoMovieHumanBodyRoots.BeyondLoop,
  s: number,
  t: number,
  toward: number,
): boolean {
  return toward * (s - humanBodyRootsStation(loop, t)) > 0;
}
