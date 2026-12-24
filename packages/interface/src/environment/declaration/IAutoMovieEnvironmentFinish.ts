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
   * Metallic factor; its material's when absent, and 0 when that states none.
   *
   * @minimum 0
   * @maximum 1
   */
  metallic?: number;

  /**
   * Microfacet roughness; its material's when absent. When that states none, a
   * warning names the finish and the value that it is drawn with.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness?: number;

  /**
   * What it is made of, which gives friction and the struck sound. Absent,
   * neither is known.
   */
  material?: AutoMovieModelMaterial;
}
