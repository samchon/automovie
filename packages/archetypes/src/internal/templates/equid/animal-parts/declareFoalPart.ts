import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { FOAL_REFERENCE } from "./FOAL_REFERENCE";
import { declareEquidPart } from "./declareEquidPart";

/** Declare a foal with its own reference sizes. */
export function declareFoalPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = FOAL_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
