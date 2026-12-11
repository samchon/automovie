import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeVambrace } from "../../weapons/AutoMovieArchetypeCostumeVambrace";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { limbArmourCells } from "./limbArmourCells";

/** Worn forearm costume. */
export function createCostumeVambraceArchetype(
  params: AutoMovieArchetypeCostumeVambrace.IParams = {},
  seed?: number,
): IAutoMovieValidation<
  AutoMovieArchetype<
    AutoMovieArchetypeCostumeVambrace.Affordance,
    AutoMovieArchetypeCostumeVambrace.Dimension
  >,
  IAutoMovieArchetypeError
> {
  return buildCostumeConstruction("vambrace", params, seed, limbArmourCells);
}
