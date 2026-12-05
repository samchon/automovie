import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";

/** Read a saved long implement recipe and call the producer for its kind. */
export function createLongToolArchetype(
  params: AutoMovieArchetypeLongTool.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLongTool.Affordance,
  AutoMovieArchetypeLongTool.Dimension
> {
  const kind: AutoMovieArchetypeLongTool.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  return AutoMovieArchetypeLongTool.PRODUCERS[kind](params, seed);
}
