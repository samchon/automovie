/** What one graphics device can hold for the shapes of a mesh. */
export interface IMorphLimits {
  /** Largest width and height of a texture, in texels. */
  readonly textureSize: number;
  /** Most targets whose weights one drawn piece can read. */
  readonly targets: number;
}
