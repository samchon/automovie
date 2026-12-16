/** Diffuse reflectance of one chromophore mixture, independent of lighting and oil. */
export interface IHumanSkinReflectance {
  /** Linear sRGB albedo after gamut clipping, each channel in `[0, 1]`. */
  readonly rgb: readonly [number, number, number];

  /**
   * Largest absolute channel change made by clipping to `[0, 1]`.
   *
   * @minimum 0
   */
  readonly clipped: number;
}
