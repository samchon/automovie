import type { IAutoMovieWaterSurfaceGerstner } from "../../fluid/IAutoMovieWaterSurfaceGerstner";
import type { IAutoMovieWaterSurfaceSea } from "../../fluid/IAutoMovieWaterSurfaceSea";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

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
  readonly waves?: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea;

  /**
   * Kilograms per cubic metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Viscosity, pascal seconds.
   *
   * @minimum 0
   */
  readonly viscosity: number;

  /** Its flow in the axes of `surface`, metres per second. */
  readonly flow: IAutoMovieVector3;

  /** How the flow grows with the height above `surface`. Absent, it is even. */
  readonly shear?: IAutoMovieStagingInfluenceFluid.IShear;

  /** How it swells and falls beside its mean. Absent, it is steady. */
  readonly gusts?: IAutoMovieStagingInfluenceFluid.IGusts;

  /** Size of the flow over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;
}
export namespace IAutoMovieStagingInfluenceFluid {
  /** `flow` times `(height / reference) ^ exponent`, 0 at the surface. */
  export interface IShear {
    /**
     * Height at which `flow` holds, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly reference: number;

    /**
     * The exponent.
     *
     * @minimum 0
     */
    readonly exponent: number;
  }

  /** Changes that follow from a seed alone and are a function of time and place. */
  export interface IGusts {
    /**
     * Their mean size as a share of the flow.
     *
     * @minimum 0
     */
    readonly intensity: number;

    /**
     * Metres over which the flow changes.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** The seed. */
    readonly seed: string;
  }
}
