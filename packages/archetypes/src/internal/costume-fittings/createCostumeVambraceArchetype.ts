import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeVambrace } from "../../models/weapons/AutoMovieArchetypeCostumeVambrace";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn vambrace. */
export function createCostumeVambraceArchetype(
  params: AutoMovieArchetypeCostumeVambrace.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeVambrace.Affordance,
  AutoMovieArchetypeCostumeVambrace.Dimension
> {
  return createWornArmour(["vambrace"], params, seed);
}
