import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { helmetArmourCells } from "./helmetArmourCells";

import { buildCostumeConstruction } from "./buildCostumeConstruction";

import type { AutoMovieArchetypeCostumeHelmet } from "../../weapons/AutoMovieArchetypeCostumeHelmet";

/** Worn helmet costume. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeHelmet.Affordance,
  AutoMovieArchetypeCostumeHelmet.Dimension
> {
  const kind: AutoMovieArchetypeCostumeHelmet.Kind = params.kind;
  return buildCostumeConstruction(kind, params, seed, helmetArmourCells);
}
