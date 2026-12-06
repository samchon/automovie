import { FILM_REFINEMENT } from "../../film-tolerance/FILM_REFINEMENT";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./IPreparedCubic";
import { prepareLeafShare } from "./prepareLeafShare";

/**
 * Whether a range's quadrature and cubic are within the refinement.
 */
export function leafRangeWithin(
  cubic: IBakeMotionPathPreparedCubic,
  low: number,
  high: number,
  length: number,
): boolean {
  if (
    Math.abs(cubic.length(low, high) - length) >
    FILM_REFINEMENT
  )
    return false;
  const ratio: (distance: number) => number = prepareLeafShare(
    low,
    high,
    1 / cubic.speed(low),
    1 / cubic.speed(high),
    length,
  );
  for (const quarter of [0.25, 0.5, 0.75]) {
    if (
      Math.abs(
        cubic.length(low, ratio(quarter * length)) - quarter * length,
      ) > FILM_REFINEMENT
    )
      return false;
  }
  return true;
}
