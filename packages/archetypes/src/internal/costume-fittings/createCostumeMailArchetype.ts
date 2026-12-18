import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeMail } from "../../models/weapons/AutoMovieArchetypeCostumeMail";
import { createWornArmour } from "./createWornArmour";

/** Draw and compile a worn mail shirt. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCostumeMail.Affordance,
  AutoMovieArchetypeCostumeMail.Dimension
> {
  return createWornArmour(["mail"], params, seed);
}
