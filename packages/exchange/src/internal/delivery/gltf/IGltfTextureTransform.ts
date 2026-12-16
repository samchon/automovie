/** Axis-aligned KHR_texture_transform on UV0. */
export interface IGltfTextureTransform {
  /** Translation in UV coordinates after scaling. */
  readonly offset: readonly number[];
  /** Componentwise UV factors. */
  readonly scale: readonly number[];
}
