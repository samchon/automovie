import type { IAutoMovieQuarters } from "../assembly/IAutoMovieQuarters";
import type { IAutoMoviePolarSector } from "./IAutoMoviePolarSector";
import type { IAutoMovieViewConic } from "./IAutoMovieViewConic";

/** Data and callback contracts shared by the ViewSection operations. */
export namespace IAutoMovieViewSection {
  /** Fixed diagonal metric for measuring a native section. */
  export interface IAxisScale {
    /** Signed dimensionless scale along the section's local X axis. */
    readonly x: number;

    /** Signed dimensionless scale along the section's local Z axis. */
    readonly z: number;
  }
  /**
   * Four positive finite support distances from the source axis. Supply chart
   * millimetres in +u, +v, −u, −v order.
   */
  export interface IBox {
    /** Four support half-extents in chart millimetres, ordered +u, +v, −u, −v. */
    extents: IAutoMovieQuarters<number>;
  }

  /**
   * Prepared four-quarter section with its actual conic source and
   * observations. Preparation leaves girth and diagonals at zero.
   */
  export interface ISection {
    /**
     * Original four directional half-extents admitted as the source support
     * box.
     */
    box: IAutoMovieViewSection.IBox;

    /**
     * Dimensionless conic shoulder shares for the quarters starting at +u, +v,
     * −u and −v.
     */
    shoulders: IAutoMovieQuarters<number>;

    /**
     * Cardinal source guide readings in quarter order, with radial derivatives
     * shared at the corresponding guide.
     */
    guides: IAutoMovieQuarters<IAutoMoviePolarSector.IGuide>;

    /**
     * Increasing-angle observations of the native conic pieces for quadrature
     * and inspection.
     */
    knots: IAutoMoviePolarSector.IGuide[];

    /**
     * Prepared rational conic quarters and their guide corrections, including
     * the producer's explicit failure state.
     */
    conics: IAutoMovieViewConic.ICurve;

    /**
     * Four zero entries in this preparation. Quarter fullness is carried by
     * shoulders.
     */
    fullness: IAutoMovieQuarters<number>;

    /**
     * Native perimeter in millimetres. Preparation leaves an unmeasured zero,
     * which the source diagnostic does not judge.
     */
    girth: number;

    /**
     * Native radii in millimetres along the four box corner directions, left at
     * zero by preparation.
     */
    diagonals: IAutoMovieQuarters<number>;
  }
}
