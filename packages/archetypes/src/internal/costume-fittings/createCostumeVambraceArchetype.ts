import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { limbArmourCells } from "./limbArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import { AutoMovieArchetypeCostumeVambrace } from "../../weapons/AutoMovieArchetypeCostumeVambrace";

/** Worn forearm costume. */
export function createCostumeVambraceArchetype(
  params: AutoMovieArchetypeCostumeVambrace.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeVambrace.Affordance,
  AutoMovieArchetypeCostumeVambrace.Dimension
> {
  return buildCostumeConstruction("vambrace", params, seed, limbArmourCells);
}
