import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";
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
