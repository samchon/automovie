import type { ISkirtPlane } from "./ISkirtPlane";

/** Smallest signed separating-plane distance over the sewn triangles. */
export function skirtGap(planes: readonly ISkirtPlane[], p: Float64Array): number | null {
  if (!planes.length) return null;
  let gap: number = Infinity;
  for (const { x, y, z, offset, corners } of planes)
    for (const v of corners) {
      const i: number = 3 * v;
      gap = Math.min(gap, p[i]! * x + p[i + 1]! * y + p[i + 2]! * z - offset);
    }
  return gap;
}
