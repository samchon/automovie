import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planDot } from "./planDot";

/*
 * The turn about world +Y, in radians within `[-PI, PI]`, taking plan vector
 * `from` to the direction of `to`.
 *
 * A turn `phi` about +Y takes world `(x, z)` to `(x cos phi + z sin phi,
 * z cos phi - x sin phi)`, so its sine is `from.z to.x - from.x to.z`.
 */
export function planTurn(
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
): number {
  return Math.atan2(from.y * to.x - from.x * to.y, planDot(from, to));
}
