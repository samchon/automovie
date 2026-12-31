import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IEasedStep } from "./IEasedStep";
import { easedStep } from "./easedStep";
import { answerEasedStep } from "./answerEasedStep";
import { refuseProduct } from "./refuseProduct";

/**
 * Prepare an eased step shaper for one peak so repeated target queries reuse the
 * bends, jerks and peak speed.
 *
 * Rejects an out-of-range product before computing the step.
 */
export function prepareEasedStep(
  peak: number,
): (
  meets: AutoMovieKinematicsEasedStep.IProps["meets"],
) => IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  let step: IEasedStep | null = null;
  let greatest: number | null = null;
  return (meets): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> => {
    if (meets.type === "product" && (meets.product < 0 || meets.product >= 3))
      return refuseProduct(meets.product);
    if (step === null) step = easedStep(peak);
    const answered = answerEasedStep(step, peak, greatest, meets);
    greatest = answered.greatest;
    return answered.result;
  };
}
