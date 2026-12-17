import type { IAutoMovieVector2 } from "@automovie/interface";

import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";

/**
 * The parameter at which a Bezier curve of up to two control points has the
 * given coordinate, or NaN unless it has it exactly once.
 *
 * FreeSewing 8a8de5a271 (MIT), `packages/core/src/utils.mjs`,
 * `curveIntersectsX` and `curveIntersectsY`: the roots of the curve's
 * polynomial between its ends.
 */
export function crossGarmentCurve(
  controls: readonly IAutoMovieVector2[],
  axis: "x" | "y",
  value: number,
): number {
  const [a, b, c, d] = controls.map((p) => p[axis] - value) as
    [number, number, number, number?];
  const roots: number[] = [a, b, c, d].every((v) => v === undefined || Number.isFinite(v))
    ? polynomialUnitRoots(
        d === undefined
          ? [a, 2 * (b - a), a - 2 * b + c]
          : [a, 3 * (b - a), 3 * (a - 2 * b + c), d - 3 * c + 3 * b - a],
      )
    : [];
  return roots.length === 1 ? roots[0]! : NaN;
}
