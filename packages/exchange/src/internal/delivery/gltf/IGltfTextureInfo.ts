import type { IGltfTextureTransform } from "./IGltfTextureTransform";

/** One material input with binding-local mapping and optional scalar controls. */
export interface IGltfTextureInfo {
  /**
   * Index of the image and sampler pair.
   *
   * @minimum 0
   */
  readonly index: number;
  /**
   * Number of the mesh's coordinate set. Absent, it is the first.
   *
   * @minimum 0
   */
  readonly texCoord?: number;
  /** Tangent-space normal slope multiplier. */
  readonly scale?: number;
  /**
   * Occlusion applied at full scale.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly strength?: number;
  /** Mapping of the coordinate set. */
  readonly extensions?: Readonly<Record<"KHR_texture_transform", IGltfTextureTransform>>;
}
