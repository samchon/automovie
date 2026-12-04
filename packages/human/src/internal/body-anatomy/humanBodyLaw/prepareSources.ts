import type { IAutoMovieHumanBodyLaw, IAutoMovieHumanBodySources, IAutoMovieHumanHeadInputs, IAutoMovieHumanLegConstruction, IAutoMovieHumanParameters, IAutoMovieHumanTrunkInputs } from "@automovie/interface";
import { AutoMovieHumanBodyPreparation } from "../../../generation/AutoMovieHumanBodyPreparation";

import { limbInputs } from "./limbInputs";
import { headInputs } from "./headInputs";

export function prepareSources(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodySources.IOriginal {
  const definitions: IAutoMovieHumanBodyLaw.ILimbInputs = limbInputs(params);
  const inputs: IAutoMovieHumanLegConstruction.IInputs = definitions.legs;
  const head: IAutoMovieHumanHeadInputs = headInputs(params);
  const trunkInputs: IAutoMovieHumanTrunkInputs =
    AutoMovieHumanBodyPreparation.trunkInputs(params, inputs);
  return AutoMovieHumanBodyPreparation.prepareSources({
    params,
    limbs: definitions,
    headInputs: head,
    trunkInputs,
  });
}
