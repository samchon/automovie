import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICoordinateSpread } from "./ICoordinateSpread";
import { walkBetweenLinks } from "./walkBetweenLinks";

/**
 * Bound the distance between the origins of two links: all lengths between them, one
 * behind the other, with every slide at its farthest.
 */
export function boundLinkReach(
  rig: IAutoMovieResolvedRig,
  a: number,
  b: number,
  { low, high }: ICoordinateSpread,
): number {
  let sum: number = 0;
  for (const link of walkBetweenLinks(rig, a, b)) {
    const { joint, first, count } = rig.links[link]!;
    const { x, y, z }: IAutoMovieVector3 = rig.rig.joints![joint]!.frame.position;
    sum += AutoMovieGeometryMath.hypot(x, y, z);
    for (
      let coordinate: number = first;
      coordinate < first + count;
      ++coordinate
    )
      if (rig.coordinates[coordinate]!.motion === "slide")
        sum +=
          Math.max(Math.abs(low[coordinate]!), Math.abs(high[coordinate]!));
  }
  return sum;
}
