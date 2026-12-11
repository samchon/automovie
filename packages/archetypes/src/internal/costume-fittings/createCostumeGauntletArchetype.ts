import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeGauntlet } from "../../weapons/AutoMovieArchetypeCostumeGauntlet";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { limbArmourCells } from "./limbArmourCells";

/** Worn gauntlet costume. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
  seed?: number,
): IAutoMovieValidation<
  AutoMovieArchetype<
    AutoMovieArchetypeCostumeGauntlet.Affordance,
    AutoMovieArchetypeCostumeGauntlet.Dimension
  >,
  IAutoMovieArchetypeError
> {
  return buildCostumeConstruction("gauntlet", params, seed, limbArmourCells);
}
