import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourSlit64 } from "../../../geometry/curve/IAutoMovieContourSlit64";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { slitCoordinate } from "./slitCoordinate";
import { slitShare } from "./slitShare";

/** Project the point and measure its residual before rounding the witness. */
export function closest(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): IAutoMovieContourSlit64.IClosestResult {
  const grid: bigint[] = finiteBinary64Grid([...a, ...b, ...p, 1]);
  let along: bigint = 0n;
  let square: bigint = 0n;
  let offset: bigint = 0n;
  for (let k: number = 0; k < 3; ++k) {
    const d: bigint = grid[3 + k]! - grid[k]!;
    const x: bigint = grid[6 + k]! - grid[k]!;
    along += d * x;
    square += d * d;
    offset += x * x;
  }
  const [n, d] = slitShare(along, square);
  const units: bigint = grid[9]!;
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  for (let i: number = 0; i < 3; ++i)
    point[i] = slitCoordinate(grid[i]!, grid[i + 3]!, n, d, units);
  return {
    p: point,
    t: roundMotionKeyFraction({ numerator: n, denominator: d }),
    distance: sqrtMotionKeyFraction({
      numerator: offset * d * d + n * (n * square - 2n * along * d),
      denominator: d * d * units * units,
    }, 0),
  };
}
