import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeEquid } from "../../../templates/animals/AutoMovieArchetypeEquid";
import { PONY_REFERENCE } from "../equid/animal-parts/PONY_REFERENCE";

/** Declare a pony with its own reference sizes. */
export function declarePonyPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = PONY_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
