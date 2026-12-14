import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export function combinedSinusoids(
  f: IAutoMovieSwivelArcs.ISinusoid,
  u: number,
  g: IAutoMovieSwivelArcs.ISinusoid,
  v: number,
): IAutoMovieSwivelArcs.ISinusoid {
  return { a: u * f.a + v * g.a, b: u * f.b + v * g.b, c: u * f.c + v * g.c };
}
