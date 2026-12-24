import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeGreave } from "../../models/weapons/AutoMovieArchetypeCostumeGreave";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn greave. */
export function createCostumeGreaveArchetype(
  params: AutoMovieArchetypeCostumeGreave.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeGreave.Affordance,
  AutoMovieArchetypeCostumeGreave.Dimension
> {
  return createWornArmour("greave", params, seed);
}
