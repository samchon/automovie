import type { AutoMovieHumanSex, IAutoMovieHumanEar } from "@automovie/interface";

import { ABOVE_TRAGION_ON_LENGTH } from "./ABOVE_TRAGION_ON_LENGTH";

export function aboveTragion(
  ear: IAutoMovieHumanEar,
  sex: AutoMovieHumanSex,
): number {
  const fit: IAboveTragionFit =
    ABOVE_TRAGION_ON_LENGTH[sex === "female" ? 0 : 1];
  return fit.a + fit.b * ear.length;
}

interface IAboveTragionFit {
  readonly a: number;
  readonly b: number;
}
