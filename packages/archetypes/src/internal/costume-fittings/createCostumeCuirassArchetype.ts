import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { torsoArmourCells } from "./torsoArmourCells";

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
