import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createValve } from "./createValve";

import { AutoMovieArchetypeValve } from "../../architecture/AutoMovieArchetypeValve";

export function createValveArchetype(
  params: AutoMovieArchetypeValve.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeValve.Affordance,
  AutoMovieArchetypeValve.Dimension
> {
  return createValve(params, seed);
}
