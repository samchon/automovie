import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairHelix } from "./IHumanHairHelix";

/**
 * Length that a hair spans along its axis. A coil spends the rest on its turns.
 *
 * @param length Straightened length, metres.
 * @param helix Curl of the hair, null when straight.
 */
export function reachHumanHair(
  length: number,
  helix: IHumanHairHelix | null,
): number {
  return helix === null
    ? length
    : length * helix.pitch / AutoMovieGeometryMath.hypot(helix.pitch, 2 * Math.PI * helix.radius);
}
