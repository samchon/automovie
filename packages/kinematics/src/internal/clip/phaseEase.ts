import type {
  AutoMovieEasing,
  IAutoMovieCubicBezierControlPoints,
} from "@automovie/interface";

// Godot 7c97c297 scene/animation/easing_equations.h:141-162 and
// scene/resources/animation.cpp:3773-3805. Invert the time coordinate,
// terminating when no distinct midpoint remains.
export function phaseEase(
  curve: AutoMovieEasing | undefined,
  controls: Readonly<IAutoMovieCubicBezierControlPoints> | null | undefined,
  t: number,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  switch (curve) {
    case "step":
      return 0;
    case "easeIn":
      return t * t;
    case "easeOut":
      return t * (2 - t);
    case "easeInOut":
      return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    case "cubicBezier": {
      if (!controls) return t;
      const { x1, y1, x2, y2 } = controls;
      function point(a: number, b: number, u: number): number {
        const v: number = 1 - u;
        return 3 * v * u * (v * a + u * b) + u * u * u;
      }
      let lo: number = 0;
      let hi: number = 1;
      for (;;) {
        const mid: number = (lo + hi) / 2;
        const x: number = point(x1, x2, mid);
        if (x === t || mid === lo || mid === hi) return point(y1, y2, mid);
        if (x < t) lo = mid;
        else hi = mid;
      }
    }
    case undefined:
    case "linear":
      return t;
  }
}
