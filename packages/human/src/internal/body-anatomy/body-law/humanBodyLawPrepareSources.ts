import type {
  IAutoMovieHumanBodySources,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawSourcesFromDefinition } from "./humanBodyLawSourcesFromDefinition";

/** Resolve common definitions before any raw geometry or whole-body bind. */
export function humanBodyLawPrepareSources(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodySources.IOriginal {
  return humanBodyLawSourcesFromDefinition(humanBodyAnatomyPrepare(params));
}
