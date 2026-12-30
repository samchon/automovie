import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/** Compare squared distances, resolving uncertain spacing and candidate ties exactly. */
export function compareScatterGaps(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  first: number,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
  second: number,
): number {
  // A difference, its square and two sums accumulate fewer than eight
  // roundings per side, including the subnormal absolute error allowance.
  const bound: number = Math.max(first, second);
  if (bound < Infinity) {
    const delta: number = first - second;
    if (Math.abs(delta) > 16 * (Number.EPSILON * bound + Number.MIN_VALUE))
      return delta;
  }
  const grid: bigint[] = finiteBinary64Grid([
    a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z,
  ]);
  let diff: bigint = 0n;
  for (let axis: number = 0; axis < 3; ++axis) {
    const left: bigint = grid[axis]! - grid[axis + 3]!;
    const right: bigint = grid[axis + 6]! - grid[axis + 9]!;
    diff += left * left - right * right;
  }
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}
