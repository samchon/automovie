import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { intersectConvexPolygons } from "../planar-intersection/intersectConvexPolygons";

/**
 * Measure the area that two triangles share.
 *
 * Its gradient integrates the normal motion over the part of each moving edge inside
 * the fixed triangle.
 *
 * @returns Square metres, or Infinity where the clipping exceeds binary64.
 */
export function projectedTriangleCover(
  moving: readonly AutoMovieVector2Tuple[],
  fixed: readonly AutoMovieVector2Tuple[],
  gradient?: number[],
): number {
  if (moving.length !== 3 || fixed.length !== 3)
    throw new RangeError("Projected cover requires two triangles.");
  const common = intersectConvexPolygons(moving, fixed);
  if (gradient) {
    for (let i: number = 0; i < 6; ++i) gradient[i] = 0;
    if (common.success) boundaryVariation(moving, fixed, gradient);
  }
  if (!common.success) return Infinity;
  return common.value.length < 3 ? 0 : Math.abs(measureTuplePlanarArea(common.value));
}

function boundaryVariation(
  moving: readonly AutoMovieVector2Tuple[],
  fixed: readonly AutoMovieVector2Tuple[],
  gradient: number[],
): void {
  const g: bigint[] = finiteBinary64Grid([
    ...moving[0]!, ...moving[1]!, ...moving[2]!,
    ...fixed[0]!, ...fixed[1]!, ...fixed[2]!, 1,
  ]);
  const area: bigint = side(0, 2, 4);
  const clip: bigint = side(6, 8, 10);
  if (area === 0n || clip === 0n) return;
  const sense: bigint = clip < 0n ? -1n : 1n;
  const sign: bigint = area < 0n ? -1n : 1n;
  for (let i: number = 0; i < 6; i += 2) {
    const j: number = (i + 2) % 6;
    let low: bigint = 0n, lower: bigint = 1n;
    let high: bigint = 1n, upper: bigint = 1n;
    let shared: boolean = false;
    for (let k: number = 6; k < 12; k += 2) {
      const next: number = k === 10 ? 6 : k + 2;
      const a: bigint = sense * side(k, next, i);
      const b: bigint = sense * side(k, next, j);
      if (a < 0n && b < 0n) {
        high = 0n;
        break;
      }
      if (a === 0n && b === 0n) shared = true;
      if (a < 0n && -a * lower > low * (b - a)) {
        low = -a;
        lower = b - a;
      }
      if (b < 0n && a * upper < high * (a - b)) {
        high = a;
        upper = a - b;
      }
    }
    const width: bigint = high * lower - low * upper;
    if (width <= 0n) continue;
    // Integral of t and of 1-t over the interval. Keep the edge
    // displacement in the numerator until after weighting the endpoint.
    const unit: bigint = lower * upper;
    const sum: bigint = high * lower + low * upper;
    const denominator: bigint = (shared ? 4n : 2n) * unit * unit * g[12]!;
    const x: bigint = sign * width * (g[j + 1]! - g[i + 1]!);
    const z: bigint = sign * width * (g[i]! - g[j]!);
    contribute(i, 2n * unit - sum);
    contribute(j, sum);

    function contribute(index: number, weight: bigint): void {
      gradient[index] = gradient[index]! + roundMotionKeyFraction({ numerator: x * weight, denominator });
      gradient[index + 1] = gradient[index + 1]! + roundMotionKeyFraction({ numerator: z * weight, denominator });
    }
  }

  function side(a: number, b: number, p: number): bigint {
    return (g[b]! - g[a]!) * (g[p + 1]! - g[a + 1]!) -
      (g[b + 1]! - g[a + 1]!) * (g[p]! - g[a]!);
  }
}
