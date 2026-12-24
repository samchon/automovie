import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeGauntlet } from "../../models/weapons/AutoMovieArchetypeCostumeGauntlet";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn gauntlet. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeGauntlet.Affordance,
  AutoMovieArchetypeCostumeGauntlet.Dimension
> {
  return createWornArmour("gauntlet", params, seed);
}
