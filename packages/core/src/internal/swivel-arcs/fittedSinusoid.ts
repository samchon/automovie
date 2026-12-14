import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export function fittedSinusoid(
  zero: number,
  quarter: number,
  half: number,
): IAutoMovieSwivelArcs.ISinusoid {
  const a: number = (zero + half) / 2;
  return { a, b: (zero - half) / 2, c: quarter - a };
}
