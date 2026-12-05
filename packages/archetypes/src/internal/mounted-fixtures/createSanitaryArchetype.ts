import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

/** Read a saved sanitary recipe and call the corresponding fixed producer. */
export function createSanitaryArchetype(
  params: AutoMovieArchetypeSanitary.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const kind: AutoMovieArchetypeSanitary.Kind = params.kind;
  return AutoMovieArchetypeSanitary.PRODUCERS[kind](params, seed);
}
