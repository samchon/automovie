import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";

/**
 * Whether a point lies on a triangle, its edges and corners included.
 *
 * Every sign is exact. A triangle without an area is the segment or the point that its corners
 * leave. A point outside the box of the triangle asks no sign.
 */
export function isOnTriangle(
  corner: ArrayLike<number>,
  at: number,
  x: number,
  y: number,
  z: number,
): boolean {
  const ax: number = corner[at]!, bx: number = corner[at + 3]!, cx: number = corner[at + 6]!;
  if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx)) return false;
  const ay: number = corner[at + 1]!, by: number = corner[at + 4]!, cy: number = corner[at + 7]!;
  if (y < Math.min(ay, by, cy) || y > Math.max(ay, by, cy)) return false;
  const az: number = corner[at + 2]!, bz: number = corner[at + 5]!, cz: number = corner[at + 8]!;
  if (z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) return false;
  if (orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, x, y, z) !== 0) return false;
  // A shadow with an area holds the point exactly where the triangle in its plane does.
  return (
    sideInShadow(ax, ay, bx, by, cx, cy, x, y) ??
    sideInShadow(ay, az, by, bz, cy, cz, y, z) ??
    sideInShadow(az, ax, bz, bx, cz, cx, z, x) ??
    // The point is in line with all three edges, and the box ends where they do.
    true
  );
}

/**
 * Whether a point lies in the shadow of a triangle, or `null` where it is in line with every
 * edge, which leaves the shadow without an area.
 */
function sideInShadow(
  au: number,
  av: number,
  bu: number,
  bv: number,
  cu: number,
  cv: number,
  u: number,
  v: number,
): boolean | null {
  const first: number = orient2d(au, av, bu, bv, u, v);
  const second: number = orient2d(bu, bv, cu, cv, u, v);
  const third: number = orient2d(cu, cv, au, av, u, v);
  const left: boolean = first > 0 || second > 0 || third > 0;
  const right: boolean = first < 0 || second < 0 || third < 0;
  return left || right ? left !== right : null;
}
