import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { readHumanEarSelection } from "../parameter-resolution/readHumanEarSelection";
import { readHumanFeatureSelection } from "../parameter-resolution/readHumanFeatureSelection";
import { readHumanSectionSelection } from "../parameter-resolution/readHumanSectionSelection";

/** Check a detached selection against the implementations available in this process. */
export function checkHumanPartFactorySelections(
  parts: IAutoMovieHumanParts | undefined,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanError[] {
  const errors: IAutoMovieHumanError[] = [];
  if (parts?.sections !== undefined)
    readHumanSectionSelection(parts.sections, "$.design.parts.sections", errors, factories);
  if (parts?.features !== undefined)
    readHumanFeatureSelection(parts.features, "$.design.parts.features", errors, factories);
  const ears = parts?.ears;
  if (ears)
    for (const side of ["left", "right"] as const)
      if (ears[side] !== undefined)
        readHumanEarSelection(ears[side], "$.design.parts.ears." + side, errors, factories);
  return errors;
}
