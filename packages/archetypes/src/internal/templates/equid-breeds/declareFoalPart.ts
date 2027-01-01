import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeEquid } from "../../../templates/animals/AutoMovieArchetypeEquid";
import { FOAL_REFERENCE } from "../equid/animal-parts/FOAL_REFERENCE";

/** Declare a foal with its own reference sizes. */
export function declareFoalPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = FOAL_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
