import type { IGltfMaterialExtensions } from "./IGltfMaterialExtensions";
import type { IGltfPbr } from "./IGltfPbr";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/** glTF core surface and coverage fields. */
export interface IGltfMaterial {
  /** Name of the source, absent for the default surface. */
  readonly name?: string;
  /** Linear metallic-roughness parameters. */
  readonly pbrMetallicRoughness: IGltfPbr;
  /**
   * Linear emitted RGB.
   *
   * @minItems 3
   * @maxItems 3
   */
  readonly emissiveFactor?: readonly number[];
  /** sRGB emission multiplied by emissiveFactor. */
  readonly emissiveTexture?: IGltfTextureInfo;
  /** Linear tangent-space normal map. */
  readonly normalTexture?: IGltfTextureInfo;
  /** Linear red-channel occlusion map. */
  readonly occlusionTexture?: IGltfTextureInfo;
  /** Surface coverage mode. */
  readonly alphaMode?: "OPAQUE" | "BLEND" | "MASK";
  /**
   * Minimum alpha for mask coverage.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly alphaCutoff?: number;
  /** Render back faces too. */
  readonly doubleSided?: boolean;
  /** Extensions needed to represent the source lobes. */
  readonly extensions?: IGltfMaterialExtensions;
}
