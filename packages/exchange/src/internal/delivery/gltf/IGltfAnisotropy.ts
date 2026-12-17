import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/** Tangent-aligned microfacet distribution under KHR_materials_anisotropy. */
export interface IGltfAnisotropy {
  /** Departure from isotropic roughness. */
  readonly anisotropyStrength: number;
  /** Counterclockwise angle in radians. */
  readonly anisotropyRotation: number;
  /** Direction and strength map. */
  readonly anisotropyTexture?: IGltfTextureInfo;
}
