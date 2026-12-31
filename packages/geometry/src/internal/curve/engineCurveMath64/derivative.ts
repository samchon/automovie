import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { squareOf } from "../../scalar-arithmetic/squareOf";
import { endpointDerivative } from "./endpointDerivative";

/**
 * Evaluate a cubic's derivative per chart unit.
 *
 * Divides by the chart width `dy`, which must be nonzero. Adds no admission.
 */
export function derivative(
  a: readonly AutoMovieVector3Tuple[],
  t: number,
  dy: number,
): AutoMovieVector3Tuple {
  if (t === 0 || t === 1) return endpointDerivative(a, t, dy, false);
  const scale: number = 3 / dy;
  const b0: number = squareOf(1 - t);
  const b1: number = 2 * (1 - t) * t;
  const b2: number = t * t;
  function coordinate(k: number): number {
    const p0: number = a[0]![k]!;
    const p1: number = a[1]![k]!;
    const p2: number = a[2]![k]!;
    const p3: number = a[3]![k]!;
    const d0: number = p1 - p0;
    const d1: number = p2 - p1;
    const d2: number = p3 - p2;
    // Overflowed differences of opposite signs have no sum. Halved controls cannot overflow one.
    if (overflowsBinary64(d0) || overflowsBinary64(d1) || overflowsBinary64(d2)) {
      const half: number =
        b0 * (p1 / 2 - p0 / 2) + b1 * (p2 / 2 - p1 / 2) + b2 * (p3 / 2 - p2 / 2);
      return (half / dy) * 6;
    }
    const difference: number = b0 * d0 + b1 * d1 + b2 * d2;
    // A subnormal width can overflow the reciprocal before multiplication.
    return Math.abs(scale) === Infinity ? (3 * difference) / dy : scale * difference;
  }
  return [coordinate(0), coordinate(1), coordinate(2)];
}
