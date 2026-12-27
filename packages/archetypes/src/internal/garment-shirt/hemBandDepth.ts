import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * Depth of a separate hem band on the shirt's torso, or zero where the torso runs
 * straight to the hem without a band.
 */
export function hemBandDepth(
  params: Pick<Shirt.IDraft, "band" | "hemBand" | "hemFabric">,
): number {
  const depth: number = params.hemBand ??
    (params.hemFabric !== undefined ? (params.band ?? 0) : 0);
  return depth > 0 ? depth : 0;
}
