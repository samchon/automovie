import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { torsoArmourCells } from "./torsoArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import type { AutoMovieArchetypeCostumeMail } from "../../weapons/AutoMovieArchetypeCostumeMail";

/** Worn mail costume. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeMail.Affordance,
  AutoMovieArchetypeCostumeMail.Dimension
> {
  return buildCostumeConstruction("mail", params, seed, torsoArmourCells);
}
