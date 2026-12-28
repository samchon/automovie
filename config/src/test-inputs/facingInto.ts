import type { TurnBy } from "./TurnBy.ts";
import { offsetFrom } from "./offsetFrom.ts";

/**
 * A site seen from inside its body.
 *
 * The outward normals of two sites that touch oppose each other. After half a
 * turn about +Z one of them agrees with the other, and both +Z run the same way.
 */
export function facingInto<const Site>(turnBy: TurnBy, site: Site) {
  return offsetFrom(site, { x: 0, y: 0, z: 0 }, turnBy("z", 180));
}
