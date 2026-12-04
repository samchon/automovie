import type { IAutoMovieHumanEar, IAutoMovieHumanHeadCanonical, IAutoMovieHumanHeadLayout, IAutoMovieHumanPair } from "@automovie/interface";

import { prepare } from "./prepare";

export function of(
  input: IAutoMovieHumanHeadLayout,
  bottom: number | undefined,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadCanonical.IOfPlaces,
): IAutoMovieHumanHeadCanonical.IOutput {
  return prepare(input, bottom, ears, places).closed();
}
