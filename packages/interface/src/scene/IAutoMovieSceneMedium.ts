import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieMedium } from "./IAutoMovieMedium";

/**
 * Participating medium authored on a scene, specified either by optical
 * coefficients or by contrast visibility distance, with optional time-varying
 * amount and optional spatial shape or carrying body frame.
 */
export interface IAutoMovieSceneMedium {
  /** Literal medium identifier unique within the scene. */
  readonly id: string;

  /** Optical attenuation specification: direct coefficients or visibility metres. */
  readonly optics:
    | IAutoMovieSceneMedium.ICoefficients
    | IAutoMovieSceneMedium.IVisibility;

  /**
   * Henyey-Greenstein phase anisotropy parameter in `(-1, 1)`.
   *
   * @exclusiveMinimum -1
   * @exclusiveMaximum 1
   */
  readonly anisotropy: number;

  /**
   * Spatial extent of the medium. Absent fills the whole scene uniformly.
   */
  readonly shape?:
    | IAutoMovieSceneMedium.IEllipsoid
    | IAutoMovieSceneMedium.ILayer;

  /**
   * Optional staged body id whose root frame carries {@link shape} over time.
   * Absent, {@link shape} stands in world coordinates.
   */
  readonly carrier?: string;

  /**
   * Dimensionless density multiplier over scene seconds (constant or piecewise
   * linear keys). Defaults to 1 when absent.
   */
  readonly amount?: number | readonly IAutoMovieSceneMedium.IAmountKey[];

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}

export namespace IAutoMovieSceneMedium {
  /** Direct scattering and absorption coefficients in inverse metres. */
  export interface ICoefficients {
    readonly type: "coefficients";
    /** @minimum 0 */
    readonly scattering: number;
    /** @minimum 0 */
    readonly absorption: number;
  }

  /**
   * Extinction specified by meteorological visibility distance in metres
   * (2 % contrast transmittance `exp(-3.912)` at {@link meters}), split by
   * single-scattering albedo.
   */
  export interface IVisibility {
    readonly type: "visibility";
    /** @exclusiveMinimum 0 */
    readonly meters: number;
    /**
     * Single-scattering albedo in `[0, 1]`; defaults to 1 (pure scattering)
     * when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly albedo?: number;
  }

  /** Ellipsoidal medium volume. */
  export interface IEllipsoid extends IAutoMovieMedium.IPlace {
    readonly type: "ellipsoid";
  }

  /** Exponentially decaying horizontal layer whose density falls as `exp(-(y - baseHeight) / scaleHeight)`. */
  export interface ILayer {
    readonly type: "layer";
    /** Reference height in metres where stated density holds. */
    readonly baseHeight: number;
    /**
     * Positive exponential decay height in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly scaleHeight: number;
  }

  /** Keyed density multiplier at one scene second. */
  export interface IAmountKey {
    /** Scene clock second. */
    readonly at: number;
    /** @minimum 0 */
    readonly value: number;
  }
}
