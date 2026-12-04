import type { AutoMovieScalarJet2 } from "@automovie/interface";

export function seed(x: number, slope: number = 1): AutoMovieScalarJet2 {
  return [x, slope, 0];
}
