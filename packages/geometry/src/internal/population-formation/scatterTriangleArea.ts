import type { IAutoMovieVector3 } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/** Return twice the area, keeping a separate scale when the cross product is uncertain. */
export function scatterTriangleArea(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number | { readonly magnitude: number; readonly exponent: number } {
  const ux: number = b.x - a.x;
  const uy: number = b.y - a.y;
  const uz: number = b.z - a.z;
  const vx: number = c.x - a.x;
  const vy: number = c.y - a.y;
  const vz: number = c.z - a.z;
  const scale: number = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz)) *
    Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
  if (scale < Infinity) {
    const x: number = uy * vz - uz * vy;
    const y: number = uz * vx - ux * vz;
    const z: number = ux * vy - uy * vx;
    // Each product has two rounded differences and one multiplication.
    // Include the subtraction of the products and subnormal rounding.
    const limit: number = 8 * (Number.EPSILON * scale + Number.MIN_VALUE);
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > limit) {
      const area: number = hypotBinary64(x, y, z);
      if (area < Infinity) return area;
    }
  }
  const values: number[] = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
  const grid: bigint[] = finiteBinary64Grid(values);
  const dx: bigint = grid[3]! - grid[0]!;
  const dy: bigint = grid[4]! - grid[1]!;
  const dz: bigint = grid[5]! - grid[2]!;
  const ex: bigint = grid[6]! - grid[0]!;
  const ey: bigint = grid[7]! - grid[1]!;
  const ez: bigint = grid[8]! - grid[2]!;
  const cross: bigint[] = [dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex]
    .map((component) => component < 0n ? -component : component);
  const largest: bigint = cross.reduce((x, y) => x > y ? x : y);
  if (largest === 0n) return 0;
  let least: number = Infinity;
  for (const value of values)
    if (value !== 0) least = Math.min(least, Math.abs(value));
  const shift: number = largest.toString(2).length - 1;
  const scaled: number[] = cross.map((significand) => roundDyadicQuotient(
    { significand, exponent: -shift }, { significand: 1n, exponent: 0 },
  ));
  return {
    magnitude: hypotBinary64(scaled[0]!, scaled[1]!, scaled[2]!),
    exponent: shift + 2 * decomposeFiniteBinary64(least).exponent,
  };
}
