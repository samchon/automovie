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

  /** Lower and upper end of the surface in metres along `+Y` of `at`, the lower one first. */
  readonly interval: readonly [number, number];

  /** Material of the surface, which may differ from that of the part that turns it. */
  readonly material: string;

  /** Draw choice conditions gating whether this band applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
