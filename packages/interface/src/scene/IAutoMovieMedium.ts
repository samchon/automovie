import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Matter spread through the air: haze, smoke, steam or dust that dims what lies
 * behind it and glows where the scene's lights cross it. It fills the whole
 * scene, or one place of it.
 *
 * Physical single scattering (Max 1995, "Optical models for direct volume
 * rendering", IEEE Transactions on Visualization and Computer Graphics): along
 * a view ray, light from a surface keeps `exp(−τ)` with `τ` the sum of
 * `scattering + absorption` over the metres it passed, and each metre of air
 * adds the scene's light scattered toward the camera, weighted by the
 * Henyey-Greenstein phase function of `anisotropy`. A film draws it in its
 * linear beauty target; a scene pass or a draw without `optics` does the same
 * with the renderer's own curve.
 *
 * A surface that shows what is behind it, such as a window, takes the haze up to
 * itself and shows what is behind through the haze of its own way. The light of
 * the haze before such a surface is taken as even along the ray.
 *
 * Several media of a scene add where they meet. The depth `fog` of a scene is
 * a renderer convention that fades toward one colour and reads no light.
 * Structural passes ignore the media.
 */
export interface IAutoMovieMedium {
  /**
   * Scattering coefficient σs per metre, finite and at least zero: the share of
   * light per metre redirected by the medium.
   *
   * @minimum 0
   */
  scattering: number;

  /**
   * Absorption coefficient σa per metre, finite and at least zero: the share of
   * light per metre the medium absorbs.
   *
   * @minimum 0
   */
  absorption: number;

  /**
   * The Henyey-Greenstein phase parameter g, within (−1, 1) (Henyey and
   * Greenstein 1941, "Diffuse radiation in the galaxy", Astrophysical Journal
   * 93): 0 scatters equally in every direction, positive values scatter
   * forward, so a light behind the haze glows toward the camera, and negative
   * values scatter back.
   *
   * @exclusiveMinimum -1
   * @exclusiveMaximum 1
   */
  anisotropy: number;

  /** The place that the medium fills. Absent fills the air of the whole scene unless {@link layer} is stated. */
  within?: IAutoMovieMedium.IPlace;

  /**
   * Exponential height-decaying layer whose density falls as
   * `exp(-(y - baseHeight) / scaleHeight)`. Mutually exclusive with {@link within}.
   */
  layer?: IAutoMovieMedium.ILayer;
}

export namespace IAutoMovieMedium {
  /**
   * An ellipsoid of matter. Both coefficients hold at its centre and fall to
   * nothing at its surface by `1 − r²`, with `r` the share of the way out, so
   * that it has no edge. Several of them together make a cloud of any outline.
   */
  export interface IPlace {
    /** Centre in the scene, metres. */
    center: IAutoMovieVector3;

    /** Turn of the three axes. */
    rotation: IAutoMovieQuaternion;

    /** Half extents along the three axes in metres, each above zero. */
    radii: IAutoMovieVector3;
  }

  /** Horizontal layer whose optical density decays exponentially with height. */
  export interface ILayer {
    /** Reference elevation in metres where stated coefficients hold. */
    readonly baseHeight: number;
    /**
     * Positive exponential decay scale height in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly scaleHeight: number;
  }
}
