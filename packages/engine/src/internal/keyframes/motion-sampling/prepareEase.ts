import type { AutoMovieEasing } from "@automovie/interface";

function clampRatio(ratio: number): number {
  return Math.min(1, Math.max(0, ratio));
}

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
      return clampRatio;
    case "easeIn":
      return (ratio: number): number => {
        const x: number = clampRatio(ratio);
        return x * x;
      };
    case "easeOut":
      return (ratio: number): number => {
        const x: number = clampRatio(ratio);
        return 1 - (1 - x) * (1 - x);
      };
    case "easeInOut":
      return (ratio: number): number => {
        const x: number = clampRatio(ratio);
        return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      };
    case "step":
      return (ratio: number): number => (clampRatio(ratio) < 1 ? 0 : 1);
  }
  throw new Error(`unknown easing curve "${String(curve)}"`);
}
