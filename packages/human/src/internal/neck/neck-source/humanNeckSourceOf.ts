import type {
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanNeckPrior,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { buildHumanNeckSource } from "../../trunk-connections/neck-prior/buildHumanNeckSource";
import { HUMAN_NECK_PRIOR_PRIOR } from "../neck-prior/HUMAN_NECK_PRIOR_PRIOR";

/**
 * Resolve world inputs into their calibration-space neck source definition
 * using an injected harmonic prior (defaulting to `HUMAN_NECK_PRIOR_PRIOR`).
 */
export function humanNeckSourceOf(
  inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
  scale: number,
  prior: IAutoMovieHumanNeckPrior.IPrior = HUMAN_NECK_PRIOR_PRIOR,
): IAutoMovieHumanNeckSource.IOutput {
  return buildHumanNeckSource(inputs, scale, prior);
}
