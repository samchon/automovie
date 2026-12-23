import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A sheet of triangles. */
export interface IAutoMovieRigLooseSheet extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "sheet";

  /** Three point numbers for each triangle. */
  readonly triangles: Uint32Array;

  /**
   * Thickness, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;

  /**
   * Mass, kilograms per square metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Resistance to stretching, newtons per metre of width.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: number;

  /**
   * Resistance to shearing, newtons per metre of width.
   *
   * @minimum 0
   */
  readonly shear: number;

  /**
   * Resistance to bending, newton metres.
   *
   * @minimum 0
   */
  readonly bend: number;

  /**
   * Pressure inside a closed sheet above that outside, pascals. Absent, none.
   */
  readonly pressure?: number;
}
