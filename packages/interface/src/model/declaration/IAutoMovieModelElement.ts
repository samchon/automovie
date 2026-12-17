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
   * Draws the shape as one whole surface without mass or collider, for a part
   * another part weighs and collides for. Only an `extrusion` takes it.
   */
  drawn?: true;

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
   * Microfacet roughness of the surface; 0.8 when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness?: number;

  /**
   * Density relative to the other parts; 1 when absent. Zero gives a weightless
   * part that still has a collider. `{ as }` gives it the mass per volume of
   * another part, whose weight may be stated as a mass or share: a branch weighs
   * as its trunk's wood does.
   *
   * @minimum 0
   */
  density?: number | IAutoMovieModelElement.ILikeness;

  /**
   * Measured mass of this part, kilograms, in place of `density` and `share`.
   * The other parts divide what it leaves of the total.
   *
   * @minimum 0
   */
  mass?: number;

  /**
   * Measured share of the total mass, in place of volume times density. A model
   * that states one states it for every part without a `mass` of its own.
   *
   * @minimum 0
   */
  share?: number;

  /** What the surface is made of, for a part something touches. */
  surface?: AutoMovieModelMaterial;
}
export namespace IAutoMovieModelElement {
  /** The same material as another part, weighed by volume. */
  export interface ILikeness {
    /** Id of that part, which states no likeness of its own. */
    as: string;
  }
}
