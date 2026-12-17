import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareGarmentRetention } from "../internal/garment-retention/prepareGarmentRetention";

/** Thin elastic loop on a rigid cylinder under axial motion. */
export namespace AutoMovieCoreGarmentRetention {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  export interface IBand {
    readonly direction: "warp" | "weft";
    /**
     * Finished relaxed circumference in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;
    /**
     * Constant band width in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
    /**
     * Support radius to the contact surface in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
    /**
     * Maximum engineering extension relative to the relaxed length.
     *
     * @minimum 0
     */
    readonly maxStrain: number;
    /**
     * Maximum radial gap in metres.
     *
     * @minimum 0
     */
    readonly maxClearance: number;
    /**
     * Equal arcs for integrating radial reaction.
     *
     * @minimum 3
     */
    readonly segments: number;
  }

  export interface IState {
    /** Signed migration in metres relative to the support. */
    readonly slip: number;
    /** Axial speed relative to the support in m/s. */
    readonly velocity: number;
  }

  export interface IInterval {
    /**
     * Interval in seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;
    /** Constant acceleration of the support along its axis in m/s². */
    readonly acceleration: number;
    /** External axial load including gravity in newtons. */
    readonly load: number;
    /**
     * Coulomb coefficient for both sticking and sliding.
     *
     * @minimum 0
     */
    readonly friction: number;
    /** Lock the current material station. Requires zero relative speed. */
    readonly pinned: boolean;
  }

  export interface IObservation extends IState {
    /** Constant axial pin reaction in newtons. */
    readonly support: number;
    /** Average signed friction force in newtons during the interval. */
    readonly friction: number;
    /** Fraction of the original axial footprint still covered at the end. */
    readonly coverage: number;
    /** Total sliding distance during the interval in metres. */
    readonly travel: number;
  }

  export interface IPrepared {
    readonly material: string;
    /** Kilograms of material in the relaxed loop. */
    readonly mass: number;
    readonly strain: number;
    /** Radial clearance in metres. */
    readonly clearance: number;
    /** Circumferential tension in newtons. */
    readonly tension: number;
    /** Sum of the magnitudes of the arc reactions in newtons. */
    readonly radial: number;
    /** Continuum contact pressure in pascals at the support surface. */
    readonly pressure: number;
    readonly advance: (
      state: IState,
      interval: IInterval,
    ) => Result<IObservation>;
  }

  /**
   * Equilibrate a circular band at fixed radius, then advance axial motion.
   * The membrane control excludes edge roll, bending, tissue deformation
   * and circumferential variations. It cannot qualify body coverage.
   */
  export function prepare(
    fabric: IAutoMovieGarmentFabric,
    band: IBand,
  ): Result<IPrepared> {
    return prepareGarmentRetention(fabric, band);
  }
}
