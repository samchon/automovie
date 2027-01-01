import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeEquid } from "../../../templates/animals/AutoMovieArchetypeEquid";
import { HORSE_REFERENCE } from "../equid/animal-parts/HORSE_REFERENCE";

/** Declare a horse with its own reference sizes. */
export function declareHorsePart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = HORSE_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
