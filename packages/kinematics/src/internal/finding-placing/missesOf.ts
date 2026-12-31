import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";

/** By how much each coordinate of a rig may miss a bound and still count as there, in its own unit. */
export function missesOf(
  rig: IAutoMovieResolvedRig,
  tolerance: IAutoMovieTolerance,
): Float64Array {
  const misses = new Float64Array(rig.coordinates.length);
  for (let i = 0; i < misses.length; ++i)
    misses[i] = coordinateAllowance(rig, i, tolerance);
  return misses;
}
