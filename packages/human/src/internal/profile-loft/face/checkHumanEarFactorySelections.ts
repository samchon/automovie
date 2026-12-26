import type { IAutoMovieHumanError, IAutoMovieHumanParts } from "@automovie/interface";

import { readHumanEarSelection } from "../../parameter-resolution/readHumanEarSelection";

/** Check a detached selection against the implementations available in this process. */
export function checkHumanEarFactorySelections(
  ears: IAutoMovieHumanParts["ears"],
): IAutoMovieHumanError[] {
  const errors: IAutoMovieHumanError[] = [];
  if (ears)
    for (const side of ["left", "right"] as const)
      if (ears[side] !== undefined)
        readHumanEarSelection(ears[side], "$.design.parts.ears." + side, errors);
  return errors;
}
