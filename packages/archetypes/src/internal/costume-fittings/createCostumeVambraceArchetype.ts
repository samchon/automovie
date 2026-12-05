import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourLimb } from "./ArmourLimb";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeVambrace } from "../../weapons/AutoMovieArchetypeCostumeVambrace";

/** Worn forearm costume. */
export function createCostumeVambraceArchetype(
  params: AutoMovieArchetypeCostumeVambrace.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeVambrace.Affordance,
  AutoMovieArchetypeCostumeVambrace.Dimension
> {
  return CostumeConstruction("vambrace", params, seed, ArmourLimb);
}
