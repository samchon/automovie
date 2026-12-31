import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

type ExactVector = readonly [x: bigint, y: bigint, z: bigint];

/**
 * Prepare the shares at which edges of two triangles go through the plane of the other one.
 *
 * All corners become whole numbers on one grid, so both ends of an edge have their heights over
 * the plane in one unit, and nothing overflows or vanishes at any size. The quotient alone is
 * rounded, once. The grid is made here and the normal of each triangle when an edge first needs
 * it, so prepare this only for two triangles that cross.
 *
 * @param one Flat XYZ triples, the corners of the first triangle from `at` on.
 * @param other The same of the second one from `bt` on.
 * @returns The share of the way from the start of an edge, numbered as in `crossTriangles`. Its
 *   ends must not both lie in the plane nor strictly on one side of it.
 */
export function prepareCrossingShare(
  one: ArrayLike<number>,
  at: number,
  other: ArrayLike<number>,
  bt: number,
): (edge: number) => number {
  const values: number[] = [];
  for (let i: number = 0; i < 9; ++i) values.push(one[at + i]!);
  for (let i: number = 0; i < 9; ++i) values.push(other[bt + i]!);
  const grid: readonly bigint[] = finiteBinary64Grid(values);
  let onFirst: ExactVector | undefined;
  let onSecond: ExactVector | undefined;
  return (edge) => {
    const second: boolean = edge > 2;
    const mover: number = second ? 9 : 0;
    const from: number = mover + 3 * (edge % 3);
    const to: number = mover + 3 * ((edge + 1) % 3);
    const normal: ExactVector = second
      ? (onFirst ??= normalAt(grid, 0))
      : (onSecond ??= normalAt(grid, 9));
    // The ends lie on both sides, so their heights add up to the height of the whole way.
    return roundDyadicQuotient(
      { significand: heightAlong(grid, normal, from, second ? 0 : 9), exponent: 0 },
      { significand: heightAlong(grid, normal, from, to), exponent: 0 },
    );
  };
}

function normalAt(grid: readonly bigint[], at: number): ExactVector {
  const ux: bigint = grid[at + 3]! - grid[at]!;
  const uy: bigint = grid[at + 4]! - grid[at + 1]!;
  const uz: bigint = grid[at + 5]! - grid[at + 2]!;
  const vx: bigint = grid[at + 6]! - grid[at]!;
  const vy: bigint = grid[at + 7]! - grid[at + 1]!;
  const vz: bigint = grid[at + 8]! - grid[at + 2]!;
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}

/** The size of the difference of two points along a normal, in units of the grid. */
function heightAlong(
  grid: readonly bigint[],
  [x, y, z]: ExactVector,
  p: number,
  q: number,
): bigint {
  const height: bigint =
    x * (grid[p]! - grid[q]!) +
    y * (grid[p + 1]! - grid[q + 1]!) +
    z * (grid[p + 2]! - grid[q + 2]!);
  return height < 0n ? -height : height;
}
