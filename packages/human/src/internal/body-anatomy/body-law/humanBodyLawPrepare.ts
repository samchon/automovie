import type {
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyPreparationComplete } from "../body-preparation/humanBodyPreparationComplete";
import { humanBodyLawPrepareSources } from "./humanBodyLawPrepareSources";

/**
 * Complete production metadata from the same common context; head and whole
 * bind records are explicitly requested here.
 */
export function humanBodyLawPrepare(
  params: IAutoMovieHumanParameters,
  original?: IAutoMovieHumanBodySources.IOriginal,
): IAutoMovieHumanBodyPreparation.IOutput {
  return humanBodyPreparationComplete(
    original ?? humanBodyLawPrepareSources(params),
  );
}
