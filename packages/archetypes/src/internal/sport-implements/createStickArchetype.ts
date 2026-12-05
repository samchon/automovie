import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";

/** Reads a saved stick recipe using its canonical producer. */
export function createStickArchetype(
  params: AutoMovieArchetypeStick.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const kind: AutoMovieArchetypeStick.Kind = params.kind;
  return AutoMovieArchetypeStick.PRODUCERS[kind](params, seed);
}
