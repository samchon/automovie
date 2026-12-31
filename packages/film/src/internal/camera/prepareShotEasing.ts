import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieShotEasing } from "@automovie/interface";

import { prepareShotEasingWith } from "./prepareShotEasingWith";

/**
 * Bind the curve of one key to the next. It maps the elapsed share of time to
 * the share of the way, both in `[0, 1]`. Null means that a control point lies
 * outside that square.
 *
 * Because `x1, x2 in [0, 1]` makes `B_x(u) = a u^3 + b u^2 + c u` monotone on
 * `[0, 1]`, the unique real root in `[0, 1]` is found directly in closed form
 * (Cardano / Viète cubic formula, quadratic or linear for degenerate leading
 * coefficients) with certified output-error polish skip instead of iterative
 * Newton-bisection.
 *
 * @reference [W3C CSS Easing Functions Level 1](https://www.w3.org/TR/css-easing-1/#cubic-bezier-easing-functions):
 *   cubic Bezier timing function on `[0, 1]^2`
 */
export function prepareShotEasing(
  easing: IAutoMovieShotEasing = "linear",
): ((share: number) => number) | null {
  return prepareShotEasingWith(easing, AutoMovieGeometryMath);
}
