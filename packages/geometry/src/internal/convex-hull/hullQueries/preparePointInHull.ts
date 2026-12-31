import type { IAutoMovieVector3 } from "@automovie/interface";

import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import { prepareHullSide } from "./prepareHullSide";

/**
 * Prepare a test of a point inside or on a counter-clockwise XZ hull.
 *
 * A point counts as on an edge when no more than the rounding of its own and
 * the hull's coordinates puts it outside. Always `false` for a hull of fewer
 * than three vertices.
 */
export function preparePointInHull(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => boolean {
  if (hull.length < 3) return (): boolean => false;
  const count = hull.length;
  const { reach, side } = prepareHullSide(hull);
  return (point: IAutoMovieVector3): boolean => {
    const x = point.x;
    const z = point.z;
    const pad = 2 * nestedCoordinateRounding(Math.max(reach, Math.abs(x), Math.abs(z)));
    // Inside the exact fan, one containing triangle suffices. Outside it,
    // a failed padded edge is conclusive, but a near miss can also be
    // outside a neighbouring padded edge at an acute corner.
    if (count > 3) {
      let lo = 1;
      let hi = count - 1;
      if (side(0, lo, x, z) > 0 && side(hi, 0, x, z) > 0) {
        while (hi - lo > 1) {
          const mid = Math.floor((lo + hi) / 2);
          if (side(0, mid, x, z) >= 0) lo = mid;
          else hi = mid;
        }
        if (side(lo, hi, x, z) >= 0) return true;
        if (side(lo, hi, x, z, pad) < 0) return false;
      }
    }
    for (let i = 0; i < count; ++i)
      if (side(i, i + 1 === count ? 0 : i + 1, x, z, pad) < 0) return false;
    return true;
  };
}
