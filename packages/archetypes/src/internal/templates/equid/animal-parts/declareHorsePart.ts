import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";

/** Declare one horse part through the equid helper with its own reference sizes. */
import { HORSE_REFERENCE } from "./HORSE_REFERENCE";

export function declareHorsePart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = HORSE_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
