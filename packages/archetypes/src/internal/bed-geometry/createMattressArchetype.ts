import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platform } from "./BedConstruction";

import { AutoMovieArchetypeMattress } from "../../furniture/AutoMovieArchetypeMattress";

export function createMattressArchetype(
  params: AutoMovieArchetypeMattress.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMattress.Affordance,
  AutoMovieArchetypeMattress.Dimension
> {
  return platform("mattress", params, seed);
}
