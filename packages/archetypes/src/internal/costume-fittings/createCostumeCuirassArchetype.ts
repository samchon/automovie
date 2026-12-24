import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeCuirass } from "../../models/weapons/AutoMovieArchetypeCostumeCuirass";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn cuirass. */
export function createCostumeCuirassArchetype(
  params: AutoMovieArchetypeCostumeCuirass.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeCuirass.Affordance,
  AutoMovieArchetypeCostumeCuirass.Dimension
> {
  return createWornArmour("cuirass", params, seed);
}
