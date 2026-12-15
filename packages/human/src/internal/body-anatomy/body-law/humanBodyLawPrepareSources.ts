import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanParameters,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import { humanBodyPreparationPrepareSources } from "../body-preparation/humanBodyPreparationPrepareSources";
import { humanBodyPreparationTrunkInputs } from "../body-preparation/humanBodyPreparationTrunkInputs";
import { humanBodyLawHeadInputs } from "./humanBodyLawHeadInputs";
import { humanBodyLawLimbInputs } from "./humanBodyLawLimbInputs";

/**
 * Resolve direct common anatomical definitions and explicit original
 * factories. Required neck constraints remain inside this call; requesting a
 * head, trunk constraint, raw chain or production assembly owns its
 * additional work.
 *
 * @param params Public input.
 * @returns Common local boundary/world frame and explicit family requests; no
 *   completed head, whole bind or tree.
 */
export function humanBodyLawPrepareSources(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodySources.IOriginal {
  const definitions: IAutoMovieHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(
    params,
  );
  const inputs: IAutoMovieHumanLegConstruction.IInputs = definitions.legs;
  const head: IAutoMovieHumanHeadInputs = humanBodyLawHeadInputs(params);
  const trunkInputs: IAutoMovieHumanTrunkInputs =
    humanBodyPreparationTrunkInputs(params, inputs);
  return humanBodyPreparationPrepareSources({
    params,
    limbs: definitions,
    headInputs: head,
    trunkInputs,
  });
}
