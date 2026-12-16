import type { IAutoMovieModel } from "@automovie/interface";

/** One generated part with a material ID resolved in its owning model. */
export function createExportModel(): IAutoMovieModel {
  return {
    id: "model-1", name: null, origin: "generated", skeleton: null, asset: null, body: null,
    materials: [{
      id: "mat-1", name: null, baseColor: { r: 0.8, g: 0.1, b: 0.1, a: 1, hex: null },
      metallic: 0, roughness: 0.6, emissive: null, opacity: 1, baseColorTexture: null,
    }],
    parts: [{
      id: "part-1", name: null, attachedBone: null, material: "mat-1", transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.4, height: 0.6, depth: 0.2 } },
    }],
  };
}
