import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { sliding } from "./StorageMechanisms";

import { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";

export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeDrawerUnit.Dimension
> {
  return sliding(params.kind, params, seed);
}
