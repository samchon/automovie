import type { IAutoMovieVector3 } from "@automovie/interface";

import * as V from "../vectors/vector3";

/**
 * Prepare a reader that turns draws in `[0, 1)` into a point, evenly over the
 * area of triangles.
 *
 * Within a triangle it folds the square by the root of one draw: Turk 1990,
 * "Generating random points in triangles", Graphics Gems.
 *
 * @returns Null where the triangles have no area.
 */
export function strewTriangles(
  points: readonly IAutoMovieVector3[],
  triangles: readonly number[],
): ((draw: (salt: number) => number) => IAutoMovieVector3) | null {
  const ends: number[] = [];
  const corners: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] = [];
  let area: number = 0;
  for (let i: number = 0; i + 2 < triangles.length; i += 3) {
    const a: IAutoMovieVector3 = points[triangles[i]!]!;
    const b: IAutoMovieVector3 = points[triangles[i + 1]!]!;
    const c: IAutoMovieVector3 = points[triangles[i + 2]!]!;
    const own: number = V.length(V.cross(V.subtract(b, a), V.subtract(c, a))) /
      2;
    if (!(own > 0)) continue;
    ends.push((area += own));
    corners.push([a, b, c]);
  }
  if (corners.length === 0) return null;
  return (draw): IAutoMovieVector3 => {
    const wanted: number = draw(0x74726961) * area;
    let low: number = 0;
    let high: number = ends.length - 1;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (wanted < ends[middle]!) high = middle;
      else low = middle + 1;
    }
    const [a, b, c] = corners[low]!;
    const root: number = Math.sqrt(draw(0x74726975));
    const share: number = draw(0x74726976);
    return V.add(
      V.scale(a, 1 - root),
      V.add(V.scale(b, root * (1 - share)), V.scale(c, root * share)),
    );
  };
}
