import type { IAutoMovieColor } from "../color/IAutoMovieColor";

/**
 * Scene-wide exponential-squared depth fog matching the viewer's FogExp2
 * projection.
 *
 * Transmittance is `T(d) = exp(-(density * d)^2)` and the rendered color is
 * `subject * T(d) + color * (1 - T(d))`, where `d` is camera-axis depth rather
 * than radial distance. The squared law is the renderer's convention rather
 * than physical Beer-Lambert extinction and gives equal attenuation to opposite
 * signed depths.
 *
 * Density is inverse metres; half-transmittance occurs at `sqrt(ln(2)) /
 * density`, approximately `0.8326 / density` metres. Zero density gives unit
 * transmission.
 */
export interface IAutoMovieFog {
  /**
   * Finite nonnegative squared-depth fog density in inverse metres.
   * Half-transmittance is approximately 0.8326/density metres for positive
   * density; zero gives unit transmission in this renderer convention, not a
   * measured vacuum. Not read while `medium` is given.
   *
   * @minimum 0
   */
  density: number;

  /**
   * The air as an even medium, which replaces the squared law. The share of
   * light that passes `s` metres along the ray itself is
   * `exp(-(absorption + scattering) * s)`, so turning the camera changes
   * nothing. An object at the visibility `V` keeps 2 % of its contrast when
   * the sum is `3.912 / V`. The squared law passes a half at the same distance
   * when the sum is `0.8325 * density`.
   */
  medium?: IAutoMovieFog.IMedium;

  /**
   * The color the atmosphere tends to at full extinction: what an infinitely
   * distant subject becomes. Linear components, like every other
   * {@link IAutoMovieColor}; the alpha slot is opacity-irrelevant here, so
   * `null` is its ordinary value.
   *
   * A scene usually wants this to match its background, otherwise the horizon
   * cuts a visible seam where fogged geometry meets unfogged sky.
   */
  color: IAutoMovieColor;
}

export namespace IAutoMovieFog {
  /** Losses of light in each metre of the air. */
  export interface IMedium {
    /**
     * Share turned into heat, in inverse metres, as by smoke.
     *
     * @minimum 0
     */
    absorption: number;

    /**
     * Share sent another way, in inverse metres, as by water droplets.
     *
     * @minimum 0
     */
    scattering: number;
  }
}
