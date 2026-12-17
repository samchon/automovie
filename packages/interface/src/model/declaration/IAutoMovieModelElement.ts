import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";
import type { IAutoMovieModelShape } from "./IAutoMovieModelShape";

/**
 * One declared part: its shape in its own frame, its look and its weight beside
 * the other parts. Connections place it.
 */
export interface IAutoMovieModelElement {
  /**
   * Part id, unique in the model. A shape of several convex cells publishes them
   * as `<id>-0`, `<id>-1` and so on; naming `id` in a joint, fragment or mass
   * request names them all.
   */
  id: string;

  /** The part's shape. */
  shape: IAutoMovieModelShape;

  /**
   * Flat sRGB swatch; a mid grey when absent.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  color?: string;

  /**
   * Opacity; opaque when absent. Zero keeps the part's mass and collider without
   * drawing it.
   *
   * @minimum 0
   * @maximum 1
   */
  opacity?: number;

  /**
   * Density relative to the other parts; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  density?: number;

  /**
   * Measured share of the total mass, in place of volume times density. A model
   * that states one states it for every part with mass.
   *
   * @minimum 0
   */
  share?: number;

  /** What the surface is made of, for a part something touches. */
  surface?: AutoMovieModelMaterial;
}
