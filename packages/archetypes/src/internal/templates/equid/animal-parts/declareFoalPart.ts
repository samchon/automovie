import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";

/** Declare one foal part through the equid helper with its own reference sizes. */
import { FOAL_REFERENCE } from "./FOAL_REFERENCE";

export function declareFoalPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = FOAL_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
