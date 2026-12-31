import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { declareEquidPart } from "./declareEquidPart";

/** Declare one horse part through the equid helper with its own reference sizes. */
import { HORSE_REFERENCE } from "./HORSE_REFERENCE";

export function declareHorsePart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = HORSE_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
