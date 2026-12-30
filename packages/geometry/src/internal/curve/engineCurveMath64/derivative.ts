import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
    const difference: number = (
      b0 * (a[1]![k]! - a[0]![k]!) +
      b1 * (a[2]![k]! - a[1]![k]!) +
      b2 * (a[3]![k]! - a[2]![k]!)
    );
    // A subnormal width can overflow the reciprocal before multiplication.
    return Math.abs(scale) === Infinity ? (3 * difference) / dy : scale * difference;
  }
  return [coordinate(0), coordinate(1), coordinate(2)];
}
