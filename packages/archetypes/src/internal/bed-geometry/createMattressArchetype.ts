import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platform } from "./BedConstruction";

import { AutoMovieArchetypeMattress } from "../../furniture/AutoMovieArchetypeMattress";

/** Build a mattress resting directly on the floor. */
export function createMattressArchetype(
  params: AutoMovieArchetypeMattress.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMattress.Affordance,
  AutoMovieArchetypeMattress.Dimension
> {
  return platform("mattress", params, seed);
}
