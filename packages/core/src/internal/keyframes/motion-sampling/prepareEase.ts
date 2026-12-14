import type { AutoMovieEasing } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Prepare a normalized easing curve: maps a linear ratio in `[0, 1]` between
 * two keyframes to an eased ratio in `[0, 1]`.
 *
 * Covers the named {@link AutoMovieEasing} curves. `cubicBezier` is handled
 * separately by {@link prepareCubicBezierEasing} since it needs the
 * keyframe's control points; passing `"cubicBezier"` here falls back to
 * linear.
 */
export function prepareEase(
  curve: AutoMovieEasing,
): (ratio: number) => number {
  switch (curve) {
    case "linear":
    case "cubicBezier":
      // The control points are evaluated by prepareCubicBezierEasing.
      return clampUnitInterval;
    case "easeIn":
      return (ratio: number): number => {
        const x: number = clampUnitInterval(ratio);
        return x * x;
      };
    case "easeOut":
      return (ratio: number): number => {
        const x: number = clampUnitInterval(ratio);
        return 1 - (1 - x) * (1 - x);
      };
    case "easeInOut":
      return (ratio: number): number => {
        const x: number = clampUnitInterval(ratio);
        return x < 0.5 ? 2 * x * x : 1 - powBinary64(-2 * x + 2, 2) / 2;
      };
    case "step":
      return (ratio: number): number => (clampUnitInterval(ratio) < 1 ? 0 : 1);
  }
}
