import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { bookcaseStorageMechanisms } from "./bookcaseStorageMechanisms";

import type { AutoMovieArchetypeBookcase } from "../../furniture/AutoMovieArchetypeBookcase";

/** Build a floor-standing bookcase with five open shelf supports. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeBookcase.Dimension
> {
  return bookcaseStorageMechanisms(params, seed);
}
