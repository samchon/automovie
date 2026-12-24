import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/** A range that depends on the value of another coordinate of the rig. */
export interface IAutoMovieRigRangeBy {
  /**
   * The other coordinate. Where coordinates depend on each other in a ring, one of
   * them loses this range, with a finding.
   */
  readonly coordinate: IAutoMovieRigCoordinate;

  /**
   * The range at values of the other one, in rising order. It is linear between
   * rows and constant beyond them.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigRangeBy.IRow[];
}
export namespace IAutoMovieRigRangeBy {
  /** The range at one value of the other coordinate. */
  export interface IRow {
    /** Value of the other coordinate, in its unit. */
    readonly at: number;

    /** Least value there. */
    readonly least: number;

    /** Greatest value there. */
    readonly most: number;
  }
}
