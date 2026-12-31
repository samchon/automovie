import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";

/**
 * Whether the positive X ray crosses this packed triangle. Include each
 * edge's lower Y endpoint only, so neighbours agree on a shared edge.
 * Compare determinant signs separately to avoid scaling a cubic by an area.
 */
export function crossesTriangle(
  corners: ArrayLike<number>,
  at: number,
  x: number,
  y: number,
  z: number,
): boolean {
  const ay = corners[at + 1]!, by = corners[at + 4]!, cy = corners[at + 7]!;
  if ((ay <= y) === (by <= y) && (ay <= y) === (cy <= y)) return false;
  const az = corners[at + 2]!, bz = corners[at + 5]!, cz = corners[at + 8]!;
  if (above(ay, az, by, bz) === (above(by, bz, cy, cz) !== above(cy, cz, ay, az))) return false;
  const facing = orient2d(ay, az, by, bz, cy, cz);
  if (facing === 0) return false;
  const side = orient3d(
    corners[at]!, ay, az, corners[at + 3]!, by, bz, corners[at + 6]!, cy, cz, x, y, z,
  );
  return facing > 0 ? side > 0 : side < 0;

  function above(u: number, v: number, s: number, t: number): boolean {
    if ((u <= y) === (s <= y)) return false;
    if (v === t) return v > z;
    const side = orient2d(u, v, s, t, y, z);
    return u < s ? side < 0 : side > 0;
  }
}
