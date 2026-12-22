import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * `x y' - y x'` per radian of swivel, whose sign is that of the turning of
 * `atan2(y, x)`. The squared terms of the product cancel, so it is a sinusoid.
 */
export function sinusoidWinding(
  x: IAutoMovieSwivelArcs.ISinusoid,
  y: IAutoMovieSwivelArcs.ISinusoid,
): IAutoMovieSwivelArcs.ISinusoid {
  return {
    a: x.b * y.c - y.b * x.c,
    b: x.a * y.c - y.a * x.c,
    c: y.a * x.b - x.a * y.b,
  };
}
