import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export function scaledSinusoid(
  f: IAutoMovieSwivelArcs.ISinusoid,
  by: number,
): IAutoMovieSwivelArcs.ISinusoid {
  return { a: f.a * by, b: f.b * by, c: f.c * by };
}
