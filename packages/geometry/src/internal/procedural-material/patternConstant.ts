import type { IAutoMovieProceduralPattern } from "@automovie/interface";

export function patternConstant(value: number): IAutoMovieProceduralPattern {
  return { type: "constant", value };
}
