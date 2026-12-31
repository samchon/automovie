import { orient2d } from "../binary64/orient2d";

/**
 * Whether three corners span a face in any coordinate projection.
 * Indices are component offsets into either packed triangles or a vertex table.
 */
export function hasTriangleArea(
  corners: ArrayLike<number>,
  at: number,
  b: number = at + 3,
  c: number = at + 6,
): boolean {
  const ax = corners[at]!, ay = corners[at + 1]!, az = corners[at + 2]!;
  const bx = corners[b]!, by = corners[b + 1]!, bz = corners[b + 2]!;
  const cx = corners[c]!, cy = corners[c + 1]!, cz = corners[c + 2]!;
  const x = ax !== bx || ax !== cx;
  const y = ay !== by || ay !== cy;
  const z = az !== bz || az !== cz;
  return (x && y && orient2d(ax, ay, bx, by, cx, cy) !== 0) ||
    (y && z && orient2d(ay, az, by, bz, cy, cz) !== 0) ||
    (z && x && orient2d(az, ax, bz, bx, cz, cx) !== 0);
}
