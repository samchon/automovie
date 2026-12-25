import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { IHumanBodySources } from "../IHumanBodySources";
import { humanBodyAnatomyPrepare } from "../body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-sources/humanBodySourcesCreate";

/** Resolve a person's measured inputs straight from the parameters. */
export function humanBodyLawPrepareSources(
  params: IAutoMovieHumanParameters,
): IHumanBodySources.IOriginal {
  return humanBodySourcesCreate(humanBodyAnatomyPrepare(params));
}
