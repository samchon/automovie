import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { limbArmourCells } from "./limbArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import type { AutoMovieArchetypeCostumeGauntlet } from "../../weapons/AutoMovieArchetypeCostumeGauntlet";

/** Worn gauntlet costume. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGauntlet.Affordance,
  AutoMovieArchetypeCostumeGauntlet.Dimension
> {
  return buildCostumeConstruction("gauntlet", params, seed, limbArmourCells);
}
