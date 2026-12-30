import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/** Only the two incident controls contribute to a cubic endpoint rate. */
export function endpointDerivative(
  span: readonly AutoMovieVector3Tuple[],
  endpoint: 0 | 1,
  dy: number,
  strict: boolean = true,
): AutoMovieVector3Tuple {
  const a: AutoMovieVector3Tuple = span[2 * endpoint]!;
  const b: AutoMovieVector3Tuple = span[2 * endpoint + 1]!;
  const scale: number = 3 / dy;
  function component(first: number, last: number): number {
    const delta: number = last - first;
    // A tiny chart can overflow the scale even for a constant component.
    if (delta === 0) return delta / dy;
    const ordinary: number = scale * delta;
    if (ordinary !== 0 && !overflowsBinary64(ordinary)) return ordinary;
    const grid: bigint[] = finiteBinary64Grid([first, last, dy]);
    const rise: bigint = 3n * (grid[1]! - grid[0]!);
    const width: bigint = grid[2]!;
    const magnitude: number = roundDyadicQuotient(
      { significand: rise < 0n ? -rise : rise, exponent: 0 },
      { significand: width < 0n ? -width : width, exponent: 0 },
    );
    if (strict && (magnitude === 0 || magnitude === Infinity))
      throw new Error("Cubic endpoint derivative is unresolved in binary64");
    return (rise < 0n) !== (width < 0n) ? -magnitude : magnitude;
  }
  return [component(a[0], b[0]), component(a[1], b[1]), component(a[2], b[2])];
}
