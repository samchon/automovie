import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { walker } from "./MobilityAidConstruction";

import { AutoMovieArchetypeWalker } from "../../props/AutoMovieArchetypeWalker";

export function createWalkerArchetype(
  params: AutoMovieArchetypeWalker.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWalker.Affordance,
  AutoMovieArchetypeWalker.Dimension
> {
  return walker(params, seed);
}
