import type { IAutoMovieFluidWavesGerstner } from "../../fluid/IAutoMovieFluidWavesGerstner";
import type { IAutoMovieFluidWavesSea } from "../../fluid/IAutoMovieFluidWavesSea";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

/**
 * A fluid that surrounds bodies: it bears them by the volume below its surface
 * and pushes them by their speed against it.
 */
export interface IAutoMovieStagingInfluenceFluid {
  /** The variant. */
  readonly type: "fluid";

  /** What it acts on. */
  readonly on: IAutoMovieBodySet;

  /**
   * The frame that carries the fluid. Its XZ plane is the surface, below which
   * the fluid lies.
   */
  readonly surface: IAutoMovieFrameReference;

  /** Whether the fluid ends at that surface or fills all space. */
  readonly bounded: boolean;

  /**
   * Waves that run over the surface, in its axes and with their level above its XZ plane. What
   * floats rises, leans and goes along with them. Each solid is borne at eight points, so waves
   * much shorter than a solid are not felt by it. Absent, the surface is that XZ plane.
   */
  readonly waves?: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea;

  /**
   * Kilograms per cubic metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: IAutoMovieStagingNumber;

  /**
   * Viscosity, pascal seconds.
   *
   * @minimum 0
   */
  readonly viscosity: IAutoMovieStagingNumber;

  /** Its flow in the axes of `surface`, metres per second. */
  readonly flow: IAutoMovieStagingVector3;

  /** How the flow grows with the height above `surface`. Absent, it is even. */
  readonly shear?: IAutoMovieStagingInfluenceFluid.IShear;

  /** How it swells and falls beside its mean. Absent, it is steady. */
  readonly gusts?: IAutoMovieStagingInfluenceFluid.IGusts;

  /** Size of the flow over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;

  /**
   * Optional reference to a declared environment water body so ground, physics
   * buoyancy, and rendering share one level, wave law, and current (#8829).
   */
  readonly water?: IAutoMovieStagingInfluenceFluid.IWaterReference;
}
export namespace IAutoMovieStagingInfluenceFluid {
  /** `flow` times `(height / reference) ^ exponent`, 0 at the surface. */
  export interface IShear {
    /**
     * Height at which `flow` holds, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly reference: IAutoMovieStagingNumber;

    /**
     * The exponent.
     *
     * @minimum 0
     */
    readonly exponent: IAutoMovieStagingNumber;
  }

  /** Changes that follow from a seed alone and are a function of time and place. */
  export interface IGusts {
    /**
     * Their mean size as a share of the flow.
     *
     * @minimum 0
     */
    readonly intensity: IAutoMovieStagingNumber;

    /**
     * Metres over which the flow changes.
     *
     * @exclusiveMinimum 0
     */
    readonly length: IAutoMovieStagingNumber;

    /** The seed. */
    readonly seed: string;
  }

  /** Reference to a place's shared water declaration with optional time-varying level (#8829). */
  export interface IWaterReference {
    /** Optional environment declaration id; defaults to the staging's environment. */
    readonly environment?: string;
    /** Path to the water declaration inside the environment or region. */
    readonly path: readonly [string, ...string[]];
    /** Optional time-varying surface level override in metres over the staging clock. */
    readonly level?: IAutoMovieStagingScalar;
  }
}
