import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadInputsOf } from "../../head/head-inputs/humanHeadInputsOf";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyPreparationPrepareSources } from "../body-preparation/humanBodyPreparationPrepareSources";
import { humanBodyPreparationTrunkInputs } from "../body-preparation/humanBodyPreparationTrunkInputs";
import { humanBodyLawLimbInputs } from "./humanBodyLawLimbInputs";

/** Derive head, trunk and limb inputs in one synchronous definition. */
export function humanBodyLawSourcesFromDefinition(
  body: IHumanBodyDefinition,
): IAutoMovieHumanBodySources.IOriginal {
  return humanBodyPreparationPrepareSources(body, (definition) => {
    const { params, measures } = definition;
    const limbs: IAutoMovieHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(definition);
    const inputs: IAutoMovieHumanLegConstruction.IInputs = limbs.legs;
    const headInputs: IAutoMovieHumanHeadInputs = humanHeadInputsOf(
      params,
      measures,
      inputs.sex,
      inputs.fat,
      humanHeadAnatomyResolve(params, measures),
    );
    const trunkInputs: IAutoMovieHumanTrunkInputs =
      humanBodyPreparationTrunkInputs(params, inputs, measures);
    return { limbs, headInputs, trunkInputs };
  });
}
