import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { HORSE_REFERENCE } from "./HORSE_REFERENCE";
import { declareEquidPart } from "./declareEquidPart";

/** Declare a horse with its own reference sizes. */
export function declareHorsePart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = HORSE_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
