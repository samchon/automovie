import type {
  IAutoMovieHumanBodySources,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-sources/humanBodySourcesCreate";

/** Resolve a person's measured inputs straight from the parameters. */
export function humanBodyLawPrepareSources(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodySources.IOriginal {
  return humanBodySourcesCreate(humanBodyAnatomyPrepare(params));
}
