import type { IAutoMovieVector3 } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/**
 * A rectangular fuselage station's four corners, for a convex body through two
 * or more stations along `Z`.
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
  const right: number = sumArchetypeTerms([-1, half]);
  return [
    { x: right, y: low, z },
    { x: half, y: low, z },
    { x: half, y: high, z },
    { x: right, y: high, z },
  ];
}
