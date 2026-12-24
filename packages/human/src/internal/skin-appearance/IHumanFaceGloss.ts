/** Gloss of one place of the skin. */
export interface IHumanFaceGloss {
  /** Strength of the reflection over that of an even dielectric. */
  readonly strength: number;

  /** Width of the microfacets, the square of the perceptual roughness. */
  readonly width: number;
}
