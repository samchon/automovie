import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/** Specular intensity with neutral white color under KHR_materials_specular. */
export interface IGltfSpecular {
  /** Strength of the dielectric reflection. */
  readonly specularFactor: number;
  /** Alpha channel strength multiplier. */
  readonly specularTexture?: IGltfTextureInfo;
}
