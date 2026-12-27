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
  // Collapse a degenerate 1D sliver (e.g. a line segment with 1e-32 orthogonal FP noise)
  // to its two extreme endpoints so both end-cap half-planes are emitted.
  if (corners.length >= 3) {
    let bestA: number = 0;
    let bestB: number = 1;
    let bestDistSq: number = -1;
    for (let i: number = 0; i < corners.length; ++i) {
      const a: ILoadPlace = corners[i]!;
      for (let j: number = i + 1; j < corners.length; ++j) {
        const b: ILoadPlace = corners[j]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const dSq: number = dx * dx + dz * dz;
        if (dSq > bestDistSq) {
          bestDistSq = dSq;
          bestA = i;
          bestB = j;
        }
      }
    }
    const span: number = Math.sqrt(bestDistSq);
    if (span > near) {
      const a: ILoadPlace = corners[bestA]!;
      const b: ILoadPlace = corners[bestB]!;
      const ux: number = (b.x - a.x) / span;
      const uz: number = (b.z - a.z) / span;
      let maxPerp: number = 0;
      for (let i: number = 0; i < corners.length; ++i) {
        const c: ILoadPlace = corners[i]!;
        const perp: number = Math.abs((c.x - a.x) * uz - (c.z - a.z) * ux);
        if (perp > maxPerp) maxPerp = perp;
      }
      if (maxPerp <= near) {
        corners.length = 0;
        corners.push(a, b);
      }
    }
  }
  const [only] = corners;
  if (corners.length === 1 && only)
    return {
      bears: true, corners,
      sides: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x = 0, z = 0]) => ({ x, z, most: x * only.x + z * only.z })),
    };
  const sides: ILevelSide[] = corners.map((from, index) => {
    const to: ILoadPlace = corners[(index + 1) % corners.length]!;
    const length: number = AutoMovieGeometryMath.hypot(
      to.x - from.x,
      to.z - from.z,
    );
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
