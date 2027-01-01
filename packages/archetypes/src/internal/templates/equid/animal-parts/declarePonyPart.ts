import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";

/** Declare one pony part through the equid helper with its own reference sizes. */
import { PONY_REFERENCE } from "./PONY_REFERENCE";

export function declarePonyPart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference = PONY_REFERENCE,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeEquid.part(params, reference);
}
