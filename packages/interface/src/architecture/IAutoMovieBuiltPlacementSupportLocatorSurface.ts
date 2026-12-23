/**
 * Locator for one authored support surface, measured by its footprint and
 * height rule rather than by drawn geometry.
 *
 * @todo Waits for the engine to decide support and overlap of any two placed
 *   bodies from their shapes and loads. Then that query replaces this type.
 */
export interface IAutoMovieBuiltPlacementSupportLocatorSurface {
  /** Address an authored support surface and its height rule. */
  kind: "surface";

  /** Stable surface identity inside the queried built environment. */
  id: string;
}
