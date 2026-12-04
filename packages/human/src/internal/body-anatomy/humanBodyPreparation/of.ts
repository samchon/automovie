import type { IAutoMovieHumanBodyPreparation, IAutoMovieHumanBodySources } from "@automovie/interface";

import { prepareSources } from "./prepareSources";
import { complete } from "./complete";

export function of(
  input: IAutoMovieHumanBodySources.IInput,
): IAutoMovieHumanBodyPreparation.IOutput {
  return complete(prepareSources(input));
}
