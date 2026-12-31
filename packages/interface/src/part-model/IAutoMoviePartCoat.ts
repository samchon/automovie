import type { IAutoMoviePartLeaf } from "./IAutoMoviePartLeaf";

/**
 * Appearance fields replaced together on a selected occurrence.
 *
 * A swatch replaces the leaf's colour, including a linear base colour.
 * Omitted fields retain their previous values. The physical surface,
 * its layers and its contact properties stay unchanged.
 */
export interface IAutoMoviePartCoat extends Pick<
  IAutoMoviePartLeaf.IElement,
  "color" | "roughness" | "opacity" | "metallic"
> {}
