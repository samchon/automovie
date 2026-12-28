import type { IRoundWall } from "./IRoundWall";

/**
 * Compute the minimum radial wall thickness between sorted outer and inner round-wall
 * profiles in a single `O(N + M)` two-pointer sweep, matching `roundRadiiAt` bit-for-bit.
 */
export function measureRoundWallThickness(
  outer: readonly IRoundWall.IRow[],
  inner: readonly IRoundWall.IRow[],
): number {
  let thickness: number = Infinity;
  let io: number = 0;
  let ii: number = 0;
  let ao: number = 0;
  let ai: number = 0;
  let oy: number = io < outer.length ? outer[io]!.y : Infinity;
  let iy: number = ii < inner.length ? inner[ii]!.y : Infinity;
  let aoy: number = ao < outer.length ? outer[ao]!.y : Infinity;
  let aiy: number = ai < inner.length ? inner[ai]!.y : Infinity;
  while (io < outer.length || ii < inner.length) {
    let height: number;
    if (ii >= inner.length || (io < outer.length && oy <= iy)) {
      height = oy;
      ++io;
      oy = io < outer.length ? outer[io]!.y : Infinity;
    } else {
      height = iy;
      ++ii;
      iy = ii < inner.length ? inner[ii]!.y : Infinity;
    }
    while (ao < outer.length && aoy < height) {
      ++ao;
      aoy = ao < outer.length ? outer[ao]!.y : Infinity;
    }
    while (ai < inner.length && aiy < height) {
      ++ai;
      aiy = ai < inner.length ? inner[ai]!.y : Infinity;
    }
    const out: IRoundWall.Radii = radiiFromAbove(outer, ao, height);
    const bore: IRoundWall.Radii = radiiFromAbove(inner, ai, height);
    const gap: number = Math.min(out.x - bore.x, out.z - bore.z);
    if (gap < thickness) thickness = gap;
  }
  return thickness;
}

/**
 * Evaluate radii at `height` given the pre-located first index `above` where
 * `rows[above].y >= height` (matching `roundRadiiAt` bit-for-bit).
 */
function radiiFromAbove(
  rows: readonly IRoundWall.IRow[],
  above: number,
  height: number,
): IRoundWall.Radii {
  const to: IRoundWall.IRow = rows[Math.min(above, rows.length - 1)]!;
  const from: IRoundWall.IRow = rows[Math.max(0, above - 1)]!;
  const fromY: number = from.y;
  const toY: number = to.y;
  const share: number = toY > fromY
    ? Math.min(1, Math.max(0, (height - fromY) / (toY - fromY)))
    : 1;
  return {
    x: from.x + (to.x - from.x) * share,
    z: from.z + (to.z - from.z) * share,
  };
}
