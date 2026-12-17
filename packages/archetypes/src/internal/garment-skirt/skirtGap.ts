import type { ISkirtPlane } from "./ISkirtPlane";

/** Smallest signed separating-plane distance over the sewn triangles. */
export function skirtGap(
  planes: readonly ISkirtPlane[],
  p: Float64Array,
): number | null {
  if (!planes.length) return null;
  let gap: number = Infinity;
  for (const { x, y, z, offset, corners, weights } of planes) {
    let projection: number = -offset;
    for (let j: number = 0; j < corners.length; ++j) {
      const v: number = corners[j]!;
      const i: number = 3 * v;
      const distance: number = p[i]! * x + p[i + 1]! * y + p[i + 2]! * z;
      if (weights) projection += weights[j]! * distance;
      else gap = Math.min(gap, distance - offset);
    }
    if (weights) gap = Math.min(gap, projection);
  }
  return gap;
}
