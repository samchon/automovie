import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { limbArmourCells } from "./limbArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import type { AutoMovieArchetypeCostumeGreave } from "../../weapons/AutoMovieArchetypeCostumeGreave";

/** Worn lower-leg costume. */
export function createCostumeGreaveArchetype(
  params: AutoMovieArchetypeCostumeGreave.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGreave.Affordance,
  AutoMovieArchetypeCostumeGreave.Dimension
> {
  return buildCostumeConstruction("greave", params, seed, limbArmourCells);
}
