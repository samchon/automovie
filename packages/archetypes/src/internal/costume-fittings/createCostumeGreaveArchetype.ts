import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourLimb } from "./ArmourLimb";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeGreave } from "../../weapons/AutoMovieArchetypeCostumeGreave";

/** Worn lower-leg costume. */
export function createCostumeGreaveArchetype(
  params: AutoMovieArchetypeCostumeGreave.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGreave.Affordance,
  AutoMovieArchetypeCostumeGreave.Dimension
> {
  return CostumeConstruction("greave", params, seed, ArmourLimb);
}
