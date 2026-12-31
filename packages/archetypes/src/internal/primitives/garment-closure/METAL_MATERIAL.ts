import type { IAutoMovieGarmentSolid } from "@automovie/interface";

/** Estimated zinc or steel fastener surface. */
export const METAL_MATERIAL: IAutoMovieGarmentSolid.Material = {
  id: "metal",
  name: "metal",
  baseColor: { r: 0.55, g: 0.53, b: 0.5, a: 1, hex: null },
  metallic: 1,
  roughness: 0.4,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};
