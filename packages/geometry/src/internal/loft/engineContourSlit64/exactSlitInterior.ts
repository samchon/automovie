import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";

function ratio(n: bigint, d: bigint): number {
  return roundDyadicQuotient({ significand: n, exponent: 0 }, { significand: d, exponent: 0 });
}

/** Resolve an uncertain Gram determinant or exponent range on a common dyadic grid. */
export function exactSlitInterior(
  a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple,
  c: AutoMovieVector3Tuple, d: AutoMovieVector3Tuple,
): readonly [number, number] | null {
  const grid = finiteBinary64Grid([...a, ...b, ...c, ...d]);
  let xx = 0n, yy = 0n, xy = 0n, xz = 0n, yz = 0n;
  for (let k = 0; k < 3; ++k) {
    const x = grid[3 + k]! - grid[k]!;
    const y = grid[9 + k]! - grid[6 + k]!;
    const z = grid[6 + k]! - grid[k]!;
    xx += x * x;
    yy += y * y;
    xy += x * y;
    xz += x * z;
    yz += y * z;
  }
  const den = xx * yy - xy * xy;
  const u = xz * yy - yz * xy, v = xz * xy - yz * xx;
  if (u <= 0n || u >= den || v <= 0n || v >= den) return null;
  return [ratio(u, den), ratio(v, den)];
}
