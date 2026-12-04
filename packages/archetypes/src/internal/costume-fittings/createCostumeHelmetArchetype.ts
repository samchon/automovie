import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourHelmet } from "./ArmourHelmet";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeHelmet } from "../../weapons/AutoMovieArchetypeCostumeHelmet";

/** Worn helmet costume. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeHelmet.Affordance,
  AutoMovieArchetypeCostumeHelmet.Dimension
> {
  const kind: AutoMovieArchetypeCostumeHelmet.Kind = params.kind;
  return CostumeConstruction(kind, params, seed, ArmourHelmet);
}
