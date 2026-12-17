import type { IAutoMovieVector2 } from "@automovie/interface";

import { bendGarmentCurve } from "./bendGarmentCurve";
import { listGarmentDistances } from "./listGarmentDistances";

/** FreeSewing's `stepsPerMm` of 10, in steps per metre. */
const STEPS: number = 10_000;

/**
 * The parameter at which a Bezier curve has run the given share of its length,
 * or the given length, or NaN unless that lies within the curve.
 *
 * FreeSewing 8a8de5a271 (MIT), `packages/core/src/path.mjs`, `shiftAlong`,
 * `shiftFractionAlong` and `__shiftAlongBezier`: walk the curve in equal steps
 * of its parameter, a share standing for that share of the walked length. The
 * last step is divided here instead of rounded up. The control polygon is at
 * least as long as the curve, so steps are no coarser.
 */
export function walkGarmentCurve(
  controls: readonly IAutoMovieVector2[],
  reach: { readonly fraction: number } | { readonly length: number },
): number {
  const steps: number = Math.ceil(listGarmentDistances(controls).at(-1)! * STEPS);
  if (!(steps > 0 && steps < Infinity)) return NaN;
  const distances: number[] = listGarmentDistances(
    Array.from({ length: steps + 1 }, (_, i) => bendGarmentCurve(controls, i / steps)),
  );
  const total: number = distances.at(-1)!;
  const goal: number = "fraction" in reach
    ? reach.fraction >= 0 && reach.fraction <= 1 ? reach.fraction * total : NaN
    : reach.length;
  if (!(goal >= 0 && goal <= total)) return NaN;
  const next: number = Math.max(1, distances.findIndex((distance) => distance >= goal));
  const before: number = distances[next - 1]!;
  return (next - 1 + (goal - before) / (distances[next]! - before)) / steps;
}
