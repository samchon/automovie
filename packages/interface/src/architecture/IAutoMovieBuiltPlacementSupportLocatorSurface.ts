/**
 * Locator for one authored support surface, measured by its footprint and
 * height rule rather than by drawn geometry.
 */
export interface IAutoMovieBuiltPlacementSupportLocatorSurface {
  /** Address an authored support surface and its height rule. */
  kind: "surface";

  /** Stable surface identity inside the queried built environment. */
  id: string;
}
