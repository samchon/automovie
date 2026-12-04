import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourLimb } from "./ArmourLimb";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeGauntlet } from "../../weapons/AutoMovieArchetypeCostumeGauntlet";

/** Worn gauntlet costume. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGauntlet.Affordance,
  AutoMovieArchetypeCostumeGauntlet.Dimension
> {
  return CostumeConstruction("gauntlet", params, seed, ArmourLimb);
}
