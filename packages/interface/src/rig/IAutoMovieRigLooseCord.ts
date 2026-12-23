import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A long thin part: points joined in a row. */
export interface IAutoMovieRigLooseCord extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "cord";

  /** Whether the last point joins the first. */
  readonly closed: boolean;

  /**
   * Radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Mass, kilograms per metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Force per unit of strain, newtons. `null` cannot be stretched.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: number | null;

  /**
   * Resistance to bending, newton square metres.
   *
   * @minimum 0
   */
  readonly bend: number;

  /**
   * Resistance to twisting, newton square metres.
   *
   * @minimum 0
   */
  readonly twist: number;
}
