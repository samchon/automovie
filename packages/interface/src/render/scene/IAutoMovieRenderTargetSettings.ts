import type { AutoMovieToneMapping } from "../../cinematics/AutoMovieToneMapping";
import type { IAutoMovieSceneShadows } from "../../scene/IAutoMovieSceneShadows";

/**
 * Admitted raster, shadow and beauty-color configuration that changes render
 * cost and target identity.
 */
export interface IAutoMovieRenderTargetSettings {
  /**
   * Drawing-buffer width in pixels, a positive safe integer.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  width: number;

  /**
   * Drawing-buffer height in pixels, a positive safe integer.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  height: number;

  /**
   * Device pixel ratio applied to the drawing buffer, finite and above zero.
   *
   * @exclusiveMinimum 0
   */
  pixelRatio: number;

  /** Shadow filter, or `none` when no shadow map is rendered. */
  shadowType: "none" | IAutoMovieSceneShadows["type"];

  /** Beauty-pass tone-mapping curve. */
  toneMapping: AutoMovieToneMapping;

  /**
   * Renderer exposure multiplier, finite and above zero.
   *
   * @exclusiveMinimum 0
   */
  exposure: number;
}
