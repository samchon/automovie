import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { torsoArmourCells } from "./torsoArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import type { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";

/** Worn cuirass costume. */
export function createCostumeCuirassArchetype(
  params: AutoMovieArchetypeCostumeCuirass.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeCuirass.Affordance,
  AutoMovieArchetypeCostumeCuirass.Dimension
> {
  return buildCostumeConstruction("cuirass", params, seed, torsoArmourCells);
}
