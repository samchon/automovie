import type { IAutoMovieHumanError, IAutoMovieHumanParts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { readHumanEarSelection } from "../../parameter-resolution/readHumanEarSelection";

/** Check a detached selection against the implementations available in this process. */
export function checkHumanEarFactorySelections(
  ears: IAutoMovieHumanParts["ears"],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanError[] {
  const errors: IAutoMovieHumanError[] = [];
  if (ears)
    for (const side of ["left", "right"] as const)
      if (ears[side] !== undefined)
        readHumanEarSelection(ears[side], "$.design.parts.ears." + side, errors, factories);
  return errors;
}
