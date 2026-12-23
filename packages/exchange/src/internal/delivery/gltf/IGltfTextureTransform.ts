/** KHR_texture_transform: scale, then rotation, then offset. */
export interface IGltfTextureTransform {
  /** Translation in UV coordinates after the other two. */
  readonly offset: readonly number[];

  /** Radians about the origin, from +v toward +u. Absent, there is no turn. */
  readonly rotation?: number;

  /** Componentwise UV factors. */
  readonly scale: readonly number[];
}
