import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/**
 * Keep the requested depth even if the compiler will reject it.
 * Only a torso without a separate band has no depth.
 */
export function hemBandDepth(
  params: Pick<
    AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
    "band" | "hemBand" | "hemFabric"
  >,
): number | undefined {
  // A vest can request ribbing without stating either depth. The band limit reports it.
  return params.hemBand ?? (params.hemFabric === undefined ? undefined : (params.band ?? 0));
}
