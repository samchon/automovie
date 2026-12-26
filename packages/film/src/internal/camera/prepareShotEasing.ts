import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieShotEasing } from "@automovie/interface";

/**
 * Bind the curve of one key to the next. It maps the elapsed share of time to
 * the share of the way, both in `[0, 1]`. Null means that a control point lies
 * outside that square.
 *
 * @reference [W3C CSS Easing Functions Level 1](https://www.w3.org/TR/css-easing-1/#cubic-bezier-easing-functions):
 *   cubic Bezier timing function solved by monotonic bisection on `[0, 1]`
 */
export function prepareShotEasing(
  easing: IAutoMovieShotEasing = "linear",
): ((share: number) => number) | null {
  if (typeof easing === "string")
    return AutoMovieGeometryKeyframesOperations.prepareEase(easing);
  const { x1, y1, x2, y2 } = easing;
  if (![x1, y1, x2, y2].every((value): boolean => value >= 0 && value <= 1))
    return null;
  function point(first: number, second: number, u: number): number {
    const rest: number = 1 - u;
    return 3 * rest * u * (rest * first + u * second) + u * u * u;
  }
  // The time coordinate never decreases, so halving finds the parameter of a
  // share. It ends when no number lies between the bounds.
  return (share: number): number => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    let lo: number = 0;
    let hi: number = 1;
    for (;;) {
      const mid: number = (lo + hi) / 2;
      if (mid === lo || mid === hi) return point(y1, y2, mid);
      if (point(x1, x2, mid) < share) lo = mid;
      else hi = mid;
    }
  };
}
