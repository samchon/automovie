import type { IAutoMovieEvaluateSupportSection } from "@automovie/interface";

import { createSupportSectionQuery } from "./createSupportSectionQuery";

export function evaluateSupportSection(
  input: IAutoMovieEvaluateSupportSection.IInput,
): IAutoMovieEvaluateSupportSection.IResult {
  return createSupportSectionQuery(input)(input.offsets);
}
