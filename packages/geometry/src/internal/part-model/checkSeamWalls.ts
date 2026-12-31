import type { IAutoMovieMesh } from "@automovie/interface";

import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";

/**
 * Reject a bent wall that cuts through itself or a second wall. Winding and
 * manifold checks on the assembled caps alone cannot detect either crossing.
 * A regular stack of rings often proves separation directly. Otherwise test
 * the actual triangles, including the diagonal chosen for each quad.
 */
export function checkSeamWalls(
  mesh: IAutoMovieMesh,
  walls: readonly { first: number; columns: number; rows: number }[],
): void {
  if (separated()) return;
  if (prepareMeshSelfContact(mesh)(mesh.positions, undefined, true).crossings.length)
    throw new RangeError("The bent seam strip folds across a wall of the loft.");

  function separated(): boolean {
    const p = mesh.positions;
    const ranges: { low: number; high: number }[] = [];
    for (const { first, columns, rows } of walls) {
      if (!columns) return false;
      let low = Infinity;
      let high = 0;
      let turn = 0;
      let winding = 0;
      const width = 3 * columns;
      for (let r = 0; r < rows; ++r) {
        const start = first + r * width;
        const y = p[start + 1]!;
        if (r && y <= p[start + 1 - width]!) return false;
        for (let j = 0; j < columns; ++j) {
          const c = start + 3 * j;
          const d = j + 1 === columns ? start : c + 3;
          if (p[c + 1] !== y) return false;
          const x = p[c]!;
          const z = p[c + 2]!;
          const u = p[d]!;
          const v = p[d + 2]!;
          const size = Math.max(Math.abs(x), Math.abs(z), Math.abs(u), Math.abs(v));
          // Two products of a coordinate with a difference need up to four
          // times size squared. Keep a further factor of two for rounding.
          if (size > Math.sqrt(Number.MAX_VALUE / 8)) return false;
          const area = x * v - z * u;
          if (!turn) turn = Math.sign(area);
          // Two differences, two products and a subtraction each round by
          // at most half an ulp. Their absolute errors total less than 32
          // epsilons at this scale, including the subnormal floor.
          const error = 32 * Number.EPSILON * size * size + 32 * Number.MIN_VALUE;
          if (turn * area <= error) return false;
          if (r === 0) {
            if (z <= 0 && v > 0 && turn > 0) ++winding;
            if (z > 0 && v <= 0 && turn < 0) --winding;
            continue;
          }

          // At any intermediate height the cut through ABC runs parallel
          // to AB. Its angular direction is linear between that of AB and
          // that of AB seen from C. The second cut runs parallel to CD,
          // ending at B. Both must advance with the ring, so their winding
          // stays one and every ray from the axis meets the wall just once.
          const a = c - width;
          const b = d - width;
          const ax = p[a]!;
          const az = p[a + 2]!;
          const bx = p[b]!;
          const bz = p[b + 2]!;
          const reach = Math.max(size, Math.abs(ax), Math.abs(az), Math.abs(bx), Math.abs(bz));
          const bound = 32 * Number.EPSILON * reach * reach + 32 * Number.MIN_VALUE;
          if (turn * (x * (bz - az) - z * (bx - ax)) <= bound ||
              turn * (bx * (v - z) - bz * (u - x)) <= bound) return false;
          if (walls.length > 1) {
            // Every point of either triangle is inside this rectangle.
            const dx = Math.max(0, Math.min(ax, bx, x, u), -Math.max(ax, bx, x, u));
            const dz = Math.max(0, Math.min(az, bz, z, v), -Math.max(az, bz, z, v));
            low = Math.min(low, dx * dx + dz * dz - bound);
            high = Math.max(high, ax * ax + az * az, bx * bx + bz * bz,
              x * x + z * z, u * u + v * v);
          }
        }
      }
      if (winding !== turn) return false;
      if (walls.length > 1) {
        high += 8 * Number.EPSILON * high + 8 * Number.MIN_VALUE;
        if (ranges.some((other) => low <= other.high && other.low <= high)) return false;
        ranges.push({ low, high });
      }
    }
    return true;
  }
}
