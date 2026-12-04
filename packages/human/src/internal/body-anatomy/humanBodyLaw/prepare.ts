import type { IAutoMovieHumanBodyPreparation, IAutoMovieHumanBodySources, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyPreparation } from "../../../generation/AutoMovieHumanBodyPreparation";

import { prepareSources } from "./prepareSources";

export function prepare(
  params: IAutoMovieHumanParameters,
  original?: IAutoMovieHumanBodySources.IOriginal,
): IAutoMovieHumanBodyPreparation.IOutput {
  return AutoMovieHumanBodyPreparation.complete(
    original ?? prepareSources(params),
  );
}
