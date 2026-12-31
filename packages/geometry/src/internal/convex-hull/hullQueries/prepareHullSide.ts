import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { orient2d } from "../../binary64/orient2d";

/** Prepare one indexed side test for both boundary edges and fan diagonals. */
export function prepareHullSide(hull: readonly IAutoMovieVector3[]) {
  const x = new Float64Array(hull.length);
  const z = new Float64Array(hull.length);
  let reach = 0;
  for (let i = 0; i < hull.length; ++i) {
    const point = hull[i]!;
    x[i] = point.x;
    z[i] = point.z;
    reach = Math.max(reach, Math.abs(x[i]!), Math.abs(z[i]!));
  }

  function side(i: number, j: number, px: number, pz: number, pad = 0): number {
    const ax = x[i]!, az = z[i]!, bx = x[j]!, bz = z[j]!;
    if (!pad) return orient2d(ax, az, bx, bz, px, pz);
    const dx = bx - ax, dz = bz - az;
    const qx = px - ax, qz = pz - az;
    const span = Math.abs(dx) + Math.abs(dz);
    // Differences and products may overflow before the two sides cancel.
    if (span + Math.abs(qx) + Math.abs(qz) < Infinity) {
      const left = dx * qz;
      const right = dz * qx;
      const band = pad * span;
      const size = Math.abs(left) + Math.abs(right) + band;
      if (size < Infinity) {
        const value = left - right + band;
        // Two differences, a product and two sums per term, including subnormal tails.
        if (Math.abs(value) > 16 * (Number.EPSILON * size + Number.MIN_VALUE)) return value;
      }
    }
    const grid = finiteBinary64Grid([ax, az, bx, bz, px, pz, pad]);
    const u = grid[2]! - grid[0]!;
    const v = grid[3]! - grid[1]!;
    const det = u * (grid[5]! - grid[1]!) - v * (grid[4]! - grid[0]!);
    const bound = grid[6]! * ((u < 0n ? -u : u) + (v < 0n ? -v : v));
    return det < -bound ? -1 : det === -bound ? 0 : 1;
  }

  return { x, z, reach, side };
}
