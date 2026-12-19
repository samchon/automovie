import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeHelmet } from "../../models/weapons/AutoMovieArchetypeCostumeHelmet";
import { COSTUME_HELMET_KINDS } from "./COSTUME_HELMET_KINDS";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn open, closed or brimmed helmet. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeHelmet.Affordance,
  AutoMovieArchetypeCostumeHelmet.Dimension
> {
  return createWornArmour(COSTUME_HELMET_KINDS, params, seed);
}
