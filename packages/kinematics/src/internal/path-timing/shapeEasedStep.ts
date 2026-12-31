import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IEasedStep } from "./IEasedStep";
import { answerEasedStep } from "./answerEasedStep";
import { easedStep } from "./easedStep";
import { refuseProduct } from "./refuseProduct";

/** Shape a step and find where its target is met, or refuse a product that no share has. */
export function shapeEasedStep({
  peak,
  meets,
}: AutoMovieKinematicsEasedStep.IProps): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  if (meets.type === "product" && (meets.product < 0 || meets.product >= 3))
    return refuseProduct(meets.product);
  const step: IEasedStep = easedStep(peak);
  return answerEasedStep(step, peak, null, meets).result;
}
