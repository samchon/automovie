import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { humanBodyRootsPrepareInside } from "./humanBodyRootsPrepareInside";

/**
 * Whether a chart point lies inside a loop polygon. The point's phase is
 * taken on the branch nearest the loop's mean phase.
 */
export function humanBodyRootsInside(
  loop: IAutoMovieHumanBodyRoots.InsideLoop,
  s: number,
  t: number,
): boolean {
  return humanBodyRootsPrepareInside(loop)(s, t);
}
