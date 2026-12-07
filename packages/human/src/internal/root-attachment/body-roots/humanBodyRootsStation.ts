import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { humanBodyRootsPrepareStation } from "./humanBodyRootsPrepareStation";

/** A winding loop's station at a phase, between its samples ordered by phase. */
export function humanBodyRootsStation(
  loop: IAutoMovieHumanBodyRoots.StationLoop,
  t: number,
): number {
  return humanBodyRootsPrepareStation(loop)(t);
}
