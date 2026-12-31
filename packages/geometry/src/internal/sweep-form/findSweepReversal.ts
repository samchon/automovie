import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { dot, length, subtract } from "../vectors/vector3";
import type { ISweepMeshRing } from "./ISweepMeshRing";

/**
 * Find where a sweep runs along its section planes or back through them.
 *
 * The walls face outwards as long as the spine leaves each plane on the side of its normal.
 * A section with fixed or turned axes can lose that side. Its walls then have no room
 * between them or face inwards. A spine that turns back takes a carried section with it, so
 * one of the two planes beside a step still faces along the step.
 *
 * @returns The first ring from which the spine goes on so, or null where there is none.
 */
export function findSweepReversal(rings: readonly ISweepMeshRing[]): number | null {
  for (let ring: number = 0; ring + 1 < rings.length; ++ring) {
    const [near, far]: [ISweepMeshRing, ISweepMeshRing] = [rings[ring]!, rings[ring + 1]!];
    const way: IAutoMovieVector3 = subtract(far.frame.origin, near.frame.origin);
    const rounding: number = weldDistance(length(way));
    if (dot(way, near.frame.normal) <= rounding && dot(way, far.frame.normal) <= rounding)
      return ring;
  }
  return null;
}
