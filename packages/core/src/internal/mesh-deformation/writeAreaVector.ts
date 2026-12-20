import { AutoMovieGeometryMath } from "@automovie/geometry";
const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/*
 * Write the area vector `(b - a) x (c - a)` of three flat-XYZ vertices into
 * `out`, in square metres; its length is twice the triangle's area.
 * Returns: False when an edge difference or cross product of the finite
 * vertices overflows binary64.
 */
export function writeAreaVector(
  positions: readonly number[],
  a: number,
  b: number,
  c: number,
  out: Float64Array,
): boolean {
  const ux: number = positions[3 * b]! - positions[3 * a]!;
  const uy: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
  const uz: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
  const vx: number = positions[3 * c]! - positions[3 * a]!;
  const vy: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
  const vz: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
  const products: readonly number[] = [
    uy * vz,
    uz * vy,
    uz * vx,
    ux * vz,
    ux * vy,
    uy * vx,
  ];
  out[0] = products[0]! - products[1]!;
  out[1] = products[2]! - products[3]!;
  out[2] = products[4]! - products[5]!;
  return ![ux, uy, uz, vx, vy, vz, ...products, out[0], out[1], out[2]].some(
    overflowsBinary64,
  );
}
