import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCostumeMail } from "../../models/weapons/AutoMovieArchetypeCostumeMail";
import { createWornArmour } from "./createWornArmour";

/** Declare a worn mail shirt. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCostumeMail.Affordance,
  AutoMovieArchetypeCostumeMail.Dimension
> {
  return createWornArmour("mail", params, seed);
}
