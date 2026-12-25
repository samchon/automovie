import type { PlanarPoint } from "./PlanarPoint";
import { placeInRing } from "./placeInRing";

/**
 * Place a ring against another that it does not cross: 1 inside, -1 outside and 0 where
 * every corner of it lies on the other. A corner that both share does not decide.
 */
export function placeRingInRing(
  ring: readonly PlanarPoint[], around: readonly PlanarPoint[],
): -1 | 0 | 1 {
  for (const corner of ring) {
    const place: -1 | 0 | 1 = placeInRing(corner, around);
    if (place !== 0) return place;
  }
  return 0;
}
