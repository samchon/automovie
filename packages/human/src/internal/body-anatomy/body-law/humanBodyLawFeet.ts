import type {
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanLegConstruction,
} from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";

/** Both limb and foot-only requests use world millimetres at unit scale. */
export function humanBodyLawFeet(
  definition: IHumanBodyDefinition,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): IAutoMovieHumanFootConstruction.IInputs {
  return {
    left: definition.foot("left"),
    right: definition.foot("right"),
    fat: inputs.fat,
    muscularity: inputs.muscularity,
    scale: inputs.scale,
  };
}
