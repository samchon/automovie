import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { PONY_REFERENCE } from "./PONY_REFERENCE";
import { declareEquidPart } from "./declareEquidPart";

/** Declare a pony with its own reference sizes. */
export function declarePonyPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = PONY_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
