import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/** The derivative of a sinusoid per radian of swivel. */
export function sinusoidSlope(
  f: IAutoMovieSwivelArcs.ISinusoid,
): IAutoMovieSwivelArcs.ISinusoid {
  return { a: 0, b: f.c, c: -f.b };
}
