import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeTool } from "../../props/AutoMovieArchetypeTool";

/** Read a saved tool recipe and call the producer for its kind. */
export function createToolArchetype(
  params: AutoMovieArchetypeTool.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTool.Affordance,
  AutoMovieArchetypeTool.Dimension
> {
  const kind: AutoMovieArchetypeTool.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  return AutoMovieArchetypeTool.PRODUCERS[kind](params, seed);
}
