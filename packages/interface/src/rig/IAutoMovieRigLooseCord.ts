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

  /**
   * States that it is flat, such as a ribbon or a strap: it bends over its flat side by
   * `bend` and within that side by another number. Absent, `bend` holds in every direction.
   */
  readonly flat?: IAutoMovieRigLooseCord.IFlat;

  /**
   * How its numbers change along it, as in a rod that gets thinner. Absent, they are the
   * same everywhere.
   */
  readonly varies?: IAutoMovieRigLooseCord.IVaries;
}
export namespace IAutoMovieRigLooseCord {
  /**
   * Factors on the numbers of a cord, one for each point of `rest` and linear between two
   * points. An absent list is 1 everywhere.
   */
  export interface IVaries {
    /** Factors on `radius`, each above 0. */
    readonly radius?: Float64Array;

    /** Factors on `density`, each above 0. */
    readonly density?: Float64Array;

    /** Factors on `stretch`, each above 0. */
    readonly stretch?: Float64Array;

    /** Factors on `bend` and on that of `flat`, each 0 or greater. */
    readonly bend?: Float64Array;

    /** Factors on `twist`, each 0 or greater. */
    readonly twist?: Float64Array;
  }

  /** The flat side of a cord. */
  export interface IFlat {
    /**
     * Unit direction out of the flat side of each piece at rest, as x, y, z in turn. A piece
     * joins a point to the next one, and the last to the first where the cord is closed.
     * What of the direction lies along the piece does not count.
     */
    readonly out: Float64Array;

    /**
     * Resistance to bending within the flat side, newton square metres.
     *
     * @minimum 0
     */
    readonly bend: number;
  }
}
