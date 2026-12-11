import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { torsoArmourCells } from "./torsoArmourCells";

/** Worn cuirass costume. */
export function createCostumeCuirassArchetype(
  params: AutoMovieArchetypeCostumeCuirass.IParams = {},
  seed?: number,
): IAutoMovieValidation<
  AutoMovieArchetype<
    AutoMovieArchetypeCostumeCuirass.Affordance,
    AutoMovieArchetypeCostumeCuirass.Dimension
  >,
  IAutoMovieArchetypeError
> {
  return buildCostumeConstruction("cuirass", params, seed, torsoArmourCells);
}
