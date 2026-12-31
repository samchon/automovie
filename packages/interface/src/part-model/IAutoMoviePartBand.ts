import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartAssembly } from "./IAutoMoviePartAssembly";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Round surface that can roll on another one.
 *
 * It names what may touch and drives nothing. A joint without a band still turns, and only
 * a request for rolling needs one.
 */
export interface IAutoMoviePartBand {
  /** Port whose `+Y` is the axis of the surface and from whose origin `interval` counts. */
  readonly at: IAutoMoviePartRef;

  /** Turning axis: a rotation control of a direct child, or a joint of this assembly. */
  readonly axis: IAutoMoviePartRef | IAutoMoviePartAssembly.IJointControl;

  /**
   * Greatest distance in metres between the two axes over `interval`, across the axis.
   *
   * @minimum 0
   */
  readonly coaxialGap: number;

  /**
   * Greatest angle in degrees between the directions of the two axes.
   *
   * @minimum 0
   */
  readonly coaxialAngle: number;

  /**
   * Effective rolling radius in metres (must be positive when numeric), or a reference to a
   * declared rolling-surface port on the same rigid link as {@link at}. When a port reference
   * is supplied, the radius is resolved after child binding as the perpendicular distance from
   * the `+Y` axis of {@link at} to that port's origin in the {@link at} frame (excluding axial
   * offset along `+Y`).
   */
  readonly radius: number | IAutoMoviePartRef;

  /**
   * Lower and upper ends along `+Y` of `at`, in metres or by a port on the
   * mounted part. The resolved ends must be finite and strictly increasing.
   */
  readonly interval: readonly [number, number] | IAutoMoviePartBand.IMarkedInterval;

  /** Material of the surface, which may differ from that of the part that turns it. */
  readonly material: string;

  /** Draw choice conditions gating whether this band applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

export namespace IAutoMoviePartBand {
  /** Axial extent measured from the part after it is mounted. */
  export interface IMarkedInterval {
    /** Port on the same rigid link as `at`. Its radial offset has no effect. */
    readonly middle: IAutoMoviePartRef;

    /**
     * Multiply the signed `+Y` coordinate of `middle` in the frame of `at`
     * by each of these unitless factors to obtain the lower and upper ends.
     * For a midpoint on the positive axis, `[0.2, 1.8]` spans the middle 80%.
     */
    readonly fractions: readonly [number, number];
  }
}
