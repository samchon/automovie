import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { declareEquidPart } from "./declareEquidPart";

/** Declare one pony part through the equid helper with its own reference sizes. */
import { PONY_REFERENCE } from "./PONY_REFERENCE";

export function declarePonyPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = PONY_REFERENCE,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
