import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeHelmet } from "../../models/weapons/AutoMovieArchetypeCostumeHelmet";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn open, closed or brimmed helmet. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeHelmet.Affordance,
  AutoMovieArchetypeCostumeHelmet.Dimension
> {
  return createWornArmour(params.kind, params, seed);
}
