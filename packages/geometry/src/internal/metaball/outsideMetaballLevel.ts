import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { upperSum } from "../shape-separation/upperSum";
import type { IMetaballSupport } from "./IMetaballSupport";

/** Resolve an upper interval touching the level at a lattice corner. */
export function outsideMetaballLevel(
  supports: readonly IMetaballSupport[],
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
): boolean {
  let maximum: number = 0;
  for (const { centre, radius, strength } of supports) {
    const values: number[] = [1, radius, strength];
    for (let i: number = 0; i < 3; ++i) {
      const x: number = centre[i]!;
      values.push(x, Math.max(low[i]!, Math.min(high[i]!, x)));
    }
    const grid: bigint[] = finiteBinary64Grid(values);
    const square: bigint = grid[1]! * grid[1]!;
    let gap: bigint = square;
    for (let i: number = 3; i < 9; i += 2) {
      const d: bigint = grid[i]! - grid[i + 1]!;
      gap -= d * d;
    }
    if (gap <= 0n) continue;
    maximum = upperSum(maximum, roundMotionKeyFraction({
      numerator: grid[2]! * gap * gap * gap,
      denominator: grid[0]! * square * square * square,
    }, 1));
    if (maximum > 1) return false;
  }
  return true;
}
