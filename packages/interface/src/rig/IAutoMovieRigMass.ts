import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Mass, centre and inertia of a link at rest. */
export interface IAutoMovieRigMass {
  /**
   * Kilograms.
   *
   * @minimum 0
   */
  readonly mass: number;

  /** Centre of mass in link axes, metres. */
  readonly centre: IAutoMovieVector3;

  /** Moments of inertia `xx`, `yy`, `zz` about the centre, kg m squared. */
  readonly moments: IAutoMovieVector3;

  /**
   * Off-diagonal entries `yz`, `zx`, `xy` of the inertia matrix about the
   * centre, kg m squared, with the sign they have in the matrix.
   */
  readonly products: IAutoMovieVector3;
}
