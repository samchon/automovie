import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { prepareEasedStep } from "./prepareEasedStep";

/** Shape a step and find where its target is met, or refuse a product that no share has. */
export function shapeEasedStep({
  peak,
  meets,
}: AutoMovieKinematicsEasedStep.IProps): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  return prepareEasedStep(peak)(meets);
}
