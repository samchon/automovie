import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { siteKernel } from "./siteKernel";

// Match the unscaled range of hypotBinary64. Below 2^-390 even a
// component of 2^-450 could affect the linear factor of the kernel.
const MIN_REACH: number = powerOfTwo(-390);
const MAX_REACH: number = powerOfTwo(500);

/** Sum the sites in the same order as the system. */
export function sumSites(
  sites: Float64Array,
  dimensions: 3 | 4,
  reach: number,
  point: readonly number[],
  matrixRounding: boolean = false,
): AutoMovieVector3Tuple {
  const x: number = point[0]!;
  const y: number = point[1]!;
  const z: number = point[2]!;
  const w: number = dimensions === 4 ? point[3]! : 0;
  const direct: boolean = reach >= MIN_REACH && reach <= MAX_REACH;
  // Cover subtraction, squaring, two levels of addition and the rounded
  // reach square. Resolve the boundary band with the original division.
  const outside: number = direct ? reach * reach * (1 + 8 * Number.EPSILON) : Infinity;
  let ax: number = 0;
  let ay: number = 0;
  let az: number = 0;
  for (let o: number = 0; o < sites.length; o += dimensions + 3) {
    // A coordinate difference alone is a lower bound on the radius.
    // Reject as soon as it reaches the closed boundary of zero support.
    const dx: number = x - sites[o]!;
    if (Math.abs(dx) >= reach) continue;
    const dy: number = y - sites[o + 1]!;
    if (Math.abs(dy) >= reach) continue;
    const xy: number = direct ? dx * dx + dy * dy : 0;
    if (xy > outside) continue;
    const dz: number = z - sites[o + 2]!;
    if (Math.abs(dz) >= reach) continue;
    const dw: number = dimensions === 4 ? w - sites[o + 3]! : 0;
    if (Math.abs(dw) >= reach) continue;
    // If all components are at most 2^-450, d <= 2^-59 here. Both
    // factors round to one even if the squared distance underflows.
    const square: number = direct ? xy + (dz * dz + dw * dw) : 0;
    if (square > outside) continue;
    const distance: number = direct
      ? Math.sqrt(square)
      : hypotBinary64(dx, dy, dz, dw);
    const own: number = siteKernel(distance / reach, matrixRounding);
    if (own === 0) continue;
    const base: number = o + dimensions;
    ax += own * sites[base]!;
    ay += own * sites[base + 1]!;
    az += own * sites[base + 2]!;
  }
  return [ax, ay, az];
}
