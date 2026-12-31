import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { declareEquidPart } from "./declareEquidPart";

/** Declare one horse part through the equid helper with its own reference sizes. */
export function declareHorsePart(
  params: AutoMovieArchetypeEquid.IPartParams | undefined,
  reference: AutoMovieArchetypeEquid.IReference,
): IAutoMoviePartAssembly {
  return declareEquidPart(params, reference);
}
