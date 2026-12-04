import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { sliding } from "./StorageMechanisms";

import { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";

/** Build a three-drawer chest or a four-drawer filing cabinet. */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeDrawerUnit.Dimension
> {
  return sliding(params.kind, params, seed);
}
