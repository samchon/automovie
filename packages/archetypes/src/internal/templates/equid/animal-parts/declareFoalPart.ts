import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { declareEquidPart } from "./declareEquidPart";

/** Declare one foal part through the equid helper with its own reference sizes. */
import { FOAL_REFERENCE } from "./FOAL_REFERENCE";

export function declareFoalPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = FOAL_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
