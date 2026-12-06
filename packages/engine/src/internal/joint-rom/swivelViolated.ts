import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/*
 * Whether some swivel lies past the bound: the sinusoid's greatest value is
 * positive.
 */
export function swivelViolated(bound: IAutoMovieSwivelArcs.ISinusoid): boolean {
  return bound.a + Math.hypot(bound.b, bound.c) > 0;
}
