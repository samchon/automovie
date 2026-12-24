import type { IAutoMovieRigJoint } from "@automovie/interface";

import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { IRigBox } from "./IRigBox";
import { spreadCoordinates } from "./spreadCoordinates";

const RADIAN: number = Math.PI / 180;

/**
 * Bound how each link moves against its parent within a part of a box, three numbers
 * for each: metres of its slides, radians of its turns, and how far a slide behind a
 * turn carries its origin away from the point about which it turns.
 *
 * Two swings of a ball are apart by an angle of at most the length between their
 * vectors, because the exponential map of rotations stretches nothing.
 */
export function varyLinks(
  box: IRigBox,
  from: Float64Array,
  to: Float64Array,
  out: Float64Array,
): void {
  const { rig, coordinates } = box;
  const { low, high, way }: ICoordinateSpread = spreadCoordinates(
    box,
    from,
    to,
  );
  out.fill(0);
  for (const coordinate of coordinates.counted) {
    const { link, unit } = rig.coordinates[coordinate]!;
    // A channel moves no link.
    if (link === -1) continue;
    if (unit === "deg") {
      out[3 * link + 1]! += RADIAN * way[coordinate]!;
      continue;
    }
    out[3 * link]! += way[coordinate]!;
    const { first, joint } = rig.links[link]!;
    const { motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
    if (
      motion.type === "axes" &&
      motion.axes.slice(0, coordinate - first).some((
      axis,
    ) => axis.motion === "turn")
    )
      out[3 * link +
        2]! +=
        Math.max(Math.abs(low[coordinate]!), Math.abs(high[coordinate]!));
  }
}
