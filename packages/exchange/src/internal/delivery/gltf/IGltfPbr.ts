import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/** glTF metallic-roughness surface parameters. */
export interface IGltfPbr {
  /**
   * Linear RGBA.
   *
   * @minItems 4
   * @maxItems 4
   */
  readonly baseColorFactor: readonly number[];
  /**
   * Metalness.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly metallicFactor: number;
  /**
   * Perceptual roughness.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly roughnessFactor: number;
  /** Texture table entry carrying sRGB base color and linear alpha. */
  readonly baseColorTexture?: IGltfTextureInfo;
  /** Green roughness and blue metallic channels in linear space. */
  readonly metallicRoughnessTexture?: IGltfTextureInfo;
}
