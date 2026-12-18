import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeGreave } from "../../models/weapons/AutoMovieArchetypeCostumeGreave";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn greave. */
export function createCostumeGreaveArchetype(
  params: AutoMovieArchetypeCostumeGreave.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeGreave.Affordance,
  AutoMovieArchetypeCostumeGreave.Dimension
> {
  return createWornArmour(["greave"], params, seed);
}
