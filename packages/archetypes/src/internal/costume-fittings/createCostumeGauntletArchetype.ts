import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeGauntlet } from "../../models/weapons/AutoMovieArchetypeCostumeGauntlet";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn gauntlet. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeGauntlet.Affordance,
  AutoMovieArchetypeCostumeGauntlet.Dimension
> {
  return createWornArmour(["gauntlet"], params, seed);
}
