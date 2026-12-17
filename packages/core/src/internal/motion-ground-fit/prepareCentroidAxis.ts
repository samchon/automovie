import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import type { ICentroidAxis } from "./ICentroidAxis";

/**
 * Prepare one scaled coordinate of the arithmetic centroid.
 *
 * Drake a09e1934, geometry/proximity/bvh.cc, ComputeCentroid, sums the
 * coordinates and divides by their count. Sum in power-of-two units when the
 * total exceeds the floating-point range, and restore the original units when
 * cancellation makes that possible. Keep a subnormal mean as a sum and count
 * so a large live scale can lift it into range before division.
 */
export function prepareCentroidAxis(
  contacts: readonly IAutoMovieVector3[],
  axis: keyof IAutoMovieVector3,
  headroom: number,
): ICentroidAxis {
  const count: number = contacts.length;
  const reducedLimit: number = Number.MAX_VALUE / headroom;
  let sum: number = 0;
  let reduced: boolean = false;
  for (const contact of contacts) {
    const coordinate: number = contact[axis];
    if (reduced) {
      sum += coordinate / headroom;
      if (Math.abs(sum) <= reducedLimit) {
        sum *= headroom;
        reduced = false;
      }
    } else {
      const next: number = sum + coordinate;
      if (Math.abs(next) > Number.MAX_VALUE) {
        sum = sum / headroom + coordinate / headroom;
        reduced = true;
      } else sum = next;
    }
  }
  if (
    reduced === false &&
    Math.abs(sum) < count * powBinary64(2, -1022) &&
    sum !== 0
  )
    return { numerator: sum, divisor: count };
  // A mean of finite coordinates stays within range, up to roundoff.
  const mean: number = reduced
    ? Math.max(
        -Number.MAX_VALUE,
        Math.min(Number.MAX_VALUE, sum / (count / headroom)),
      )
    : sum / count;
  return { numerator: mean, divisor: 1 };
}
