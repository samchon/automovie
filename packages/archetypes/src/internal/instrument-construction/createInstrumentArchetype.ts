import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/** Reads a saved instrument recipe using its canonical producer. */
export function createInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const kind: AutoMovieArchetypeInstrument.Kind = params.kind;
  return AutoMovieArchetypeInstrument.PRODUCERS[kind](params, seed);
}
