import type { IAutoMovieColor } from "../../color/IAutoMovieColor";

/**
 * Optional paint on lit cartoon surfaces, in linear RGB. A material inherits
 * each omitted field from its scene. An explicit null removes the corresponding
 * effect, including a built-in highlight or rim. Without these fields a scene
 * keeps its original cartoon shading. Clear glass and unlit surfaces ignore them.
 */
export interface IAutoMovieRenderStyleBands {
  /**
   * From one to eight strictly increasing diffuse transitions. These replace
   * `steps`, `edge` and `bright` on surfaces and masses. Below the first and
   * in cast shadow the shadow colour applies. Null restores the scene's steps.
   * Flat and ink forms keep their own diffuse tone.
   *
   * @minItems 1
   * @maxItems 8
   */
  stops?: readonly IAutoMovieRenderStyleBands.IStop[] | null;

  /** Shadow multiplier overriding the scene's `shadow`. Alpha is ignored. */
  shadow?: IAutoMovieColor;

  /**
   * Half-width of the diffuse and highlight transitions in cosine units.
   * Zero uses only pixel filtering. Omission keeps the built-in widths.
   *
   * @minimum 0
   * @maximum 1
   */
  softness?: number;

  /**
   * Cosine between the normal and the light-view half vector at which the
   * visible key draws a highlight on surfaces and flat forms. Null turns it off.
   *
   * @minimum 0
   * @maximum 1
   */
  specular?: number | null;

  /** Replace a surface's backlit edge with a coloured rim. Null turns it off. */
  rim?: IAutoMovieRenderStyleBands.IRim | null;
}

/** One diffuse transition and a viewing-angle accent. */
export namespace IAutoMovieRenderStyleBands {
  /** The new tone applies from this transition up to the next one. */
  export interface IStop {
    /**
     * Cosine between the normal and the direction to the key.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /** Linear RGB multiplier of the lit base colour. Alpha is ignored. */
    tint: IAutoMovieColor;
  }

  /** Add colour times strength times (one minus the clamped view cosine) raised to the exponent. */
  export interface IRim {
    /** Linear RGB radiance at full strength. Alpha is ignored. */
    color: IAutoMovieColor;

    /**
     * Fraction added at grazing incidence.
     *
     * @minimum 0
     * @maximum 1
     */
    strength: number;

    /**
     * Positive dimensionless power. A larger power narrows the rim.
     *
     * @exclusiveMinimum 0
     */
    exponent: number;
  }
}
