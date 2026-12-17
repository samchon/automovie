import type { IAutoMovieMaterial } from "@automovie/interface";

/** Resolve the viewer's unassigned surface in linear RGB. */
export function defaultRenderMaterial(): Pick<IAutoMovieMaterial, "baseColor" | "metallic" | "roughness"> {
  return {
    baseColor: { r: 0.8, g: 0.8, b: 0.8, a: null, hex: null },
    metallic: 0,
    roughness: 0.9,
  };
}
