import type { IGltfTextureTransform } from "./IGltfTextureTransform";

/** One material input with binding-local mapping and optional scalar controls. */
export interface IGltfTextureInfo {
  /**
   * Index of the image and sampler pair.
   *
   * @minimum 0
   */
  readonly index: number;
  /** Tangent-space normal slope multiplier. */
  readonly scale?: number;
  /**
   * Occlusion applied at full scale.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly strength?: number;
  /** Axis-aligned mapping when UV0 needs a scale or translation. */
  readonly extensions?: Readonly<Record<"KHR_texture_transform", IGltfTextureTransform>>;
}
