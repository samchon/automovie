import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platformBedConstruction } from "./platformBedConstruction";

import type { AutoMovieArchetypeMattress } from "../../furniture/AutoMovieArchetypeMattress";

/** Build a mattress resting directly on the floor. */
export function createMattressArchetype(
  params: AutoMovieArchetypeMattress.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMattress.Affordance,
  AutoMovieArchetypeMattress.Dimension
> {
  return platformBedConstruction("mattress", params, seed);
}
