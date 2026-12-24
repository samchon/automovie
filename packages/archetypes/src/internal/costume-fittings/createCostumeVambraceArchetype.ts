import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeVambrace } from "../../models/weapons/AutoMovieArchetypeCostumeVambrace";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn vambrace. */
export function createCostumeVambraceArchetype(
  params: AutoMovieArchetypeCostumeVambrace.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeVambrace.Affordance,
  AutoMovieArchetypeCostumeVambrace.Dimension
> {
  return createWornArmour("vambrace", params, seed);
}
