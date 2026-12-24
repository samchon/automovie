import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarHull as PlanarHull,
} from "@automovie/geometry";

import type { ILevelSide } from "./ILevelSide";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";

const hull = PlanarHull.prepareVertices("x", "z");

/** Bound the hull of places, of which two that are as near as `near` count as one. */
export function boundLoadPlaces(
  places: readonly ILoadPlace[],
  near: number,
): ILoadRegion {
  const corners: ILoadPlace[] = [];
  for (const place of hull(places))
    if (
      corners.every((other) => AutoMovieGeometryMath.hypot(other.x - place.x, other.z - place.z) > near)
    )
      corners.push(place);
  const [only] = corners;
  if (corners.length === 1 && only)
    return {
      bears: true, corners,
      sides: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x = 0, z = 0]) => ({ x, z, most: x * only.x + z * only.z })),
    };
  const sides: ILevelSide[] = corners.map((from, index) => {
    const to: ILoadPlace = corners[(index + 1) % corners.length]!;
    const length: number = AutoMovieGeometryMath.hypot(to.x - from.x, to.z - from.z);
    const x: number = (to.z - from.z) / length;
    const z: number = (from.x - to.x) / length;
    return {
      x,
      z,
      most: Math.max(x * from.x + z * from.z, x * to.x + z * to.z),
    };
  });
  // A line ends in both directions too.
  if (corners.length === 2)
    for (const { x, z } of [...sides])
      sides.push({ x: -z, z: x, most: Math.max(...corners.map((one) => x * one.z - z * one.x)) });
  return { bears: true, corners, sides };
}
