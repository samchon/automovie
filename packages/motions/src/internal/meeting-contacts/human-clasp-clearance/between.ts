import { prepareHumanCollidersReading } from "../../collider-distance/prepareHumanCollidersReading";

import type { IPhalanx as IHumanClaspClearancePhalanx } from "./IPhalanx";

/**
 * The least signed gap from a hand's phalanges to a forearm collider.
 *
 * @param phalanges The hand's placed phalanx segments.
 * @param geometry The forearm's distance reader.
 * @returns Metres, negative inside.
 */
export function between(
  phalanges: readonly IHumanClaspClearancePhalanx[],
  geometry: ReturnType<ReturnType<typeof prepareHumanCollidersReading>>,
): number {
  let least: number = Infinity;
  for (const phalanx of phalanges)
    least = Math.min(
      least,
      geometry.segment(phalanx.from, phalanx.to).distance - phalanx.radius,
    );
  return least;
}
