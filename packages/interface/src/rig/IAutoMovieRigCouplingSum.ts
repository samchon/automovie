import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigCouplingTie } from "./IAutoMovieRigCouplingTie";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/**
 * A weighted sum of coordinates that stays in a range.
 *
 * Equal bounds make one coordinate follow the others, at a fixed ratio.
 * Unequal bounds are a range that the coordinates share. A sum of one coordinate holds
 * it, which makes sense with the members of a tie.
 *
 * @template Coordinate How a coordinate is named.
 */
export interface IAutoMovieRigCouplingSum<
  Coordinate = IAutoMovieRigCoordinate,
> extends IAutoMovieRigCouplingTie<Coordinate> {
  /** The variant. */
  readonly type: "sum";

  /** Id among the couplings. */
  readonly id: string;

  /**
   * The summands.
   *
   * @minItems 1
   */
  readonly terms: readonly IAutoMovieRigCouplingSum.ITerm<Coordinate>[];

  /** Bounds of the sum, in the unit that the factors give it. */
  readonly range: IAutoMovieRigRange;

  /**
   * One of the coordinates, when what pushes it does not move the others, because the gear
   * between them bears it. Absent, it does. The places of all are the same either way.
   */
  readonly holds?: Coordinate;
}
export namespace IAutoMovieRigCouplingSum {
  /** One coordinate times its factor. */
  export interface ITerm<Coordinate = IAutoMovieRigCoordinate> {
    /** The coordinate. */
    readonly coordinate: Coordinate;

    /** Its factor, not 0. */
    readonly factor: number;

    /**
     * The stated factor counts equal units and must be a positive safe integer
     * before conversion of coordinate units. Omit for any nonzero signed factor.
     */
    readonly count?: true;

    /** A table that is read at the coordinate, in place of its own value. */
    readonly table?: ITable;

    /**
     * A second coordinate whose value multiplies the term, such as a tilt that acts by
     * the cosine of a turn. Absent, none does.
     */
    readonly times?: Coordinate;
  }

  /** Values over a coordinate, linear between the rows. */
  export interface ITable {
    /**
     * The rows, strictly rising in `at`.
     *
     * @minItems 2
     */
    readonly rows: readonly IRow[];

    /**
     * States that the rows are one round of a coordinate that goes on without end. Each
     * round adds the way from the first value to the last one. Absent, the value stays
     * beyond the outer rows.
     */
    readonly repeats?: true;
  }

  /** One row of such a table. */
  export interface IRow {
    /** Value of the coordinate. */
    readonly at: number;

    /** What the term reads there. */
    readonly value: number;
  }
}
