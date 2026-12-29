import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { segmentShare } from "../../segment-geometry/segmentShare";

function ratio(n: bigint, d: bigint): number {
  return roundDyadicQuotient({ significand: n, exponent: 0 }, { significand: d, exponent: 0 });
}

const MIN_SPAN = powerOfTwo(-450);
const MAX_SPAN = powerOfTwo(450);

/** Use the common power-of-two grid if a product leaves the safe range. */
export function slitShare(
  p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple,
): number {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  if (x === 0 && y === 0 && z === 0) return 0;
  const dx = p[0] - a[0], dy = p[1] - a[1], dz = p[2] - a[2];
  const span = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (span >= MIN_SPAN && span <= MAX_SPAN &&
    Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) <= MAX_SPAN)
    return segmentShare(dx * x + dy * y + dz * z, x * x + y * y + z * z);
  const grid = finiteBinary64Grid([...a, ...b, ...p]);
  let along = 0n;
  let square = 0n;
  for (let k = 0; k < 3; ++k) {
    const edge = grid[3 + k]! - grid[k]!;
    along += (grid[6 + k]! - grid[k]!) * edge;
    square += edge * edge;
  }
  return along <= 0n ? 0 : along >= square ? 1 : ratio(along, square);
}
