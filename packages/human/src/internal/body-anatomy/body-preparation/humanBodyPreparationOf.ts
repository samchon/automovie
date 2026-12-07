import type {
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanBodySources,
} from "@automovie/interface";

import { humanBodyPreparationComplete } from "./humanBodyPreparationComplete";
import { humanBodyPreparationPrepareSources } from "./humanBodyPreparationPrepareSources";

/** Explicit production preparation adds actual head/eye and whole bind records, before tree assembly. */
export function humanBodyPreparationOf(
  input: IAutoMovieHumanBodySources.IInput,
): IAutoMovieHumanBodyPreparation.IOutput {
  return humanBodyPreparationComplete(
    humanBodyPreparationPrepareSources(input),
  );
}
