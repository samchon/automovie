import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A rectangular fuselage station's four corners, for a convex cell spanning
 * two or more stations along `Z`.
 *
 * @param z The station along the body.
 * @param low The floor's height.
 * @param high The top's height.
 * @param half The half-width across `X`.
 * @returns The corners at the station.
 */
export function fuselageStation(
  z: number,
  low: number,
  high: number,
  half: number,
): IAutoMovieVector3[] {
  return [
    AutoMovieCoreVector3.create(-half, low, z),
    AutoMovieCoreVector3.create(half, low, z),
    AutoMovieCoreVector3.create(half, high, z),
    AutoMovieCoreVector3.create(-half, high, z),
  ];
}
