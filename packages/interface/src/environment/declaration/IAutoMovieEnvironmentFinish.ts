import type { AutoMovieModelMaterial } from "../../model/declaration/AutoMovieModelMaterial";

/** The look and the substance of what the compiler builds itself. */
export interface IAutoMovieEnvironmentFinish {
  /**
   * Flat sRGB swatch.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  color: string;

  /**
   * Metallic factor; 0 when absent, as the Model compiler paints a flat
   * material.
   *
   * @minimum 0
   * @maximum 1
   */
  metallic?: number;

  /**
   * Microfacet roughness; 0.8 when absent, as for a model's part.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness?: number;

  /**
   * What it is made of, which selects friction and the struck sound. Absent,
   * neither is known.
   */
  material?: AutoMovieModelMaterial;
}
