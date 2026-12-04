import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";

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
