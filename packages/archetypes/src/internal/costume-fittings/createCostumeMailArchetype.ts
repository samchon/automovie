import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourTorso } from "./ArmourTorso";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeMail } from "../../weapons/AutoMovieArchetypeCostumeMail";

/** Worn mail costume. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeMail.Affordance,
  AutoMovieArchetypeCostumeMail.Dimension
> {
  return CostumeConstruction("mail", params, seed, ArmourTorso);
}
