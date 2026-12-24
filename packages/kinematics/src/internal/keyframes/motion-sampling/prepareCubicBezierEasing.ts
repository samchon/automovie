import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { BEZIER_HALVINGS } from "./BEZIER_HALVINGS";
import type { ICubicBezierAxis } from "./ICubicBezierAxis";
import type { ICubicBezierEasingClosed } from "./ICubicBezierEasingClosed";
import { prepareCubicBezierAxis } from "./prepareCubicBezierAxis";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const bracketedCrossing = AutoMovieGeometryMath.bracketedCrossing;
const clampUnitInterval = AutoMovieGeometryMath.clampUnitInterval;

/**
 * Prepare a CSS-style cubic Bézier easing `[x1, y1, x2, y2]`.
 *
 * A read solves the parametric x(s) = ratio for the curve parameter `s`
 * (Newton with a bisection fallback), then returns y(s). Endpoints are fixed
 * at (0,0)–(1,1). The caller supplies CSS-legal x controls in [0,1], as
 * validateMotion requires; finite y controls may overshoot the output
 * interval. The ratio is clamped to [0,1].
 */
export function prepareCubicBezierEasing(
  control: readonly [number, number, number, number],
): (ratio: number) => number {
  const x: ICubicBezierAxis = prepareCubicBezierAxis(control[0], control[2]);
  const y: ICubicBezierAxis = prepareCubicBezierAxis(control[1], control[3]);
  return (ratio: number): number => {
    const goal: number = clampUnitInterval(ratio);
    let s: number = goal;
    for (let i: number = 0; i < 8; ++i) {
      const dx: number = x.value(s) - goal;
      if (Math.abs(dx) < 1e-5) break;
      const slope: number = x.slope(s);
      if (Math.abs(slope) < 1e-6) break;
      s -= dx / slope;
    }
    s = clampUnitInterval(s);
    // Newton stalls where x'(s) ≈ 0 (a legal steep curve like [1,0,0,1]);
    // when the residual shows it did not converge, bisect on [0,1]: x(0)=0
    // and x(1)=1, so a root exists, and CSS-legal control x's keep x(s)
    // monotone.
    if (Math.abs(x.value(s) - goal) >= 1e-5) {
      // The bracket is closed to the width 32 bisections leave
      // (`bracketedCrossing`: false position on the cubic, then bisection for
      // whatever width that leaves), and its middle taken as before.
      const closed: ICubicBezierEasingClosed = bracketedCrossing({
        f: (u: number): number => x.value(u) - goal,
        past: (excess: number): boolean => excess >= 0,
        low: 0,
        high: 1,
        tolerance: powBinary64(2, -BEZIER_HALVINGS),
      });
      s = (closed.low + closed.high) / 2;
    }
    return y.value(s);
  };
}
