import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A soft volume of tetrahedra. */
export interface IAutoMovieRigLooseVolume extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "volume";

  /** Four point numbers for each tetrahedron. */
  readonly tetrahedra: Uint32Array;

  /**
   * Mass, kilograms per cubic metre, without that which its `carries` state by themselves.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Young's modulus, pascals.
   *
   * @exclusiveMinimum 0
   */
  readonly stiffness: number;

  /**
   * Poisson's ratio.
   *
   * @minimum 0
   * @maximum 0.5
   */
  readonly contraction: number;
}
