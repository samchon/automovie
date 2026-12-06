import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import { SANITARY_PRODUCERS } from "./SANITARY_PRODUCERS";

/** Read a saved sanitary recipe and call the corresponding fixed producer. */
export function createSanitaryArchetype(
  params: AutoMovieArchetypeSanitary.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const kind: AutoMovieArchetypeSanitary.Kind = params.kind;
  return SANITARY_PRODUCERS[kind](params, seed);
}
