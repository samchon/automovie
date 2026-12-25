import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";

/**
 * The parameters at which a curve has a corner and the way does not rest, in rising order.
 *
 * @param angle Greatest turn at one place that is no corner, radians. A slope may jump by this
 *   share of the greatest one.
 */
export function findCorners(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
  angle: number,
): readonly number[] {
  const corners: number[] = [];
  for (const { curve } of along) {
    const { width, times, coefficients }: IAutoMovieStagedCurve = curve;
    let greatest: number = 0;
    for (let at: number = 1; at < coefficients.length; at += 4)
      greatest = Math.max(greatest, Math.abs(coefficients[at]));
    for (let piece: number = 1; piece < times.length - 1; ++piece) {
      const length: number = times[piece] - times[piece - 1];
      let jumps: boolean = false;
      for (let c: number = 0; c < width; ++c) {
        const before: number = 4 * (width * (piece - 1) + c);
        const slope: number = coefficients[before +
          1] +
          length * (2 * coefficients[before +
          2] +
          3 * length * coefficients[before +
          3]);
        jumps ||=
          Math.abs(coefficients[before + 4 * width + 1] - slope) > angle * greatest;
      }
      if (
        jumps &&
        !rests.some(({ at }): boolean => Math.abs(at - times[piece]) <= PLACE_ROUNDING)
      )
        corners.push(times[piece]);
    }
  }
  corners.sort((a: number, b: number): number => a - b);
  // Two curves may have one corner.
  return corners.filter(
    (corner: number, at: number): boolean => at === 0 || corner - corners[at - 1] > PLACE_ROUNDING,
  );
}
