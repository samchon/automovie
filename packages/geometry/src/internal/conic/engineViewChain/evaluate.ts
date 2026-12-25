import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

/**
 * Evaluate a rational quadratic Bezier conic arc with endpoint weights 1 and
 * middle weight `arc.weight > 0` at `t` in `[0, 1]`, in chart millimetres.
 *
 * Positive middle weight guarantees a strictly positive denominator
 * `(1 - t)^2 + 2 w (1 - t) t + t^2 > 0` on `[0, 1]`; weights `<= -1` can
 * vanish on `[0, 1]` and are outside the admitted conic domain.
 *
 * @reference [Farin and Hansford, The Essentials of CAGD](https://doi.org/10.1201/9781439864210): chapter 13 rational quadratic Bezier conic form
 */
export function evaluate(
  arc: IAutoMovieViewChain.IArc,
  t: number,
): AutoMovieVector2Tuple {
  const s: number = 1 - t;
  const b0: number = s * s;
  const b1: number = 2 * arc.weight * s * t;
  const b2: number = t * t;
  const den: number = b0 + b1 + b2;
  return [
    (b0 * arc.start[0] + b1 * arc.control[0] + b2 * arc.end[0]) / den,
    (b0 * arc.start[1] + b1 * arc.control[1] + b2 * arc.end[1]) / den,
  ];
}
