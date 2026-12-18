import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeCuirass } from "../../models/weapons/AutoMovieArchetypeCostumeCuirass";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn cuirass. */
export function createCostumeCuirassArchetype(
  params: AutoMovieArchetypeCostumeCuirass.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeCuirass.Affordance,
  AutoMovieArchetypeCostumeCuirass.Dimension
> {
  return createWornArmour(["cuirass"], params, seed);
}
