import type { IAutoMovieProceduralPattern } from "@automovie/interface";

export function patternProduct(
  ...of: IAutoMovieProceduralPattern[]
): IAutoMovieProceduralPattern {
  return { type: "product", of };
}
