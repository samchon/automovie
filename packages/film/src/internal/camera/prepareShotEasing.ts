import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieShotEasing } from "@automovie/interface";

/**
 * Bind the curve of one key to the next. It maps the elapsed share of time to
 * the share of the way, both in `[0, 1]`. Null means that a control point lies
 * outside that square.
 *
 * @reference [W3C CSS Easing Functions Level 1](https://www.w3.org/TR/css-easing-1/#cubic-bezier-easing-functions):
 *   cubic Bezier timing function, solved by Newton steps that halving keeps within `[0, 1]`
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
  // The time coordinate never decreases, so its slope leads to the parameter of a share.
  // Where the slope leaves the bounds, or gains less than halving would, the bounds are halved.
  return (share: number): number => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    let lo: number = 0;
    let hi: number = 1;
    let u: number = share;
    let last: number = 1;
    for (;;) {
      const late: number = point(x1, x2, u) - share;
      if (late < 0) lo = u;
      else hi = u;
      const rest: number = 1 - u;
      const slope: number = 3 *
        (rest * rest * x1 +
        2 * rest * u * (x2 -
        x1) +
        u * u * (1 -
        x2));
      let next: number = u - late / slope;
      if (!(next >= lo &&
        next <= hi &&
        2 * Math.abs(next - u) <= last))
        next = (lo +
        hi) / 2;
      last = Math.abs(next - u);
      u = next;
      if (last <= SHARE) return point(y1, y2, u);
    }
  };
}

/** How exactly the parameter of a share is found. No motion of a camera or lens shows a millionth of a millionth of its way. */
const SHARE: number = 1e-12;
