import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";

/** Greatest jump of a slope that counts as rounding, a share of the greatest slope. */
const SLOPE_ROUNDING = 1e-9;

/** Greatest distance of a rest from the corner that it belongs to. */
const PLACE_ROUNDING = 1e-9;

/** The first parameter at which a curve has a corner and the way does not rest, or `null`. */
export function findCorner(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
): number | null {
  let corner: number | null = null;
  for (const { curve } of along) {
    const { width, times, coefficients }: IAutoMovieStagedCurve = curve;
    let greatest: number = 0;
    for (let at: number = 1; at < coefficients.length; at += 4) greatest = Math.max(greatest, Math.abs(coefficients[at]));
    for (let piece: number = 1; piece < times.length - 1; ++piece) {
      const length: number = times[piece] - times[piece - 1];
      if (corner !== null && times[piece] >= corner) break;
      if (rests.some(({ at }): boolean => Math.abs(at - times[piece]) <= PLACE_ROUNDING)) continue;
      for (let c: number = 0; c < width; ++c) {
        const before: number = 4 * (width * (piece - 1) + c);
        const slope: number = coefficients[before + 1] + length * (2 * coefficients[before + 2] + 3 * length * coefficients[before + 3]);
        if (Math.abs(coefficients[before + 4 * width + 1] - slope) > SLOPE_ROUNDING * greatest) corner = times[piece];
      }
    }
  }
  return corner;
}
