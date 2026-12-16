import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/** Homogeneous absorption in a closed medium under KHR_materials_volume. */
export interface IGltfVolume {
  /** Thickness in local mesh units. */
  readonly thicknessFactor: number;
  /** Green channel thickness multiplier. */
  readonly thicknessTexture?: IGltfTextureInfo;
  /** Transmittance in linear RGB at the reference distance. */
  readonly attenuationColor?: readonly number[];
  /** Reference distance in metres. */
  readonly attenuationDistance?: number;
}
