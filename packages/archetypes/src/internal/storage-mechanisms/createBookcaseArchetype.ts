import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { bookcase } from "./StorageMechanisms";

import { AutoMovieArchetypeBookcase } from "../../furniture/AutoMovieArchetypeBookcase";

/** Build a floor-standing bookcase with five open shelf supports. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeBookcase.Dimension
> {
  return bookcase(params, seed);
}
