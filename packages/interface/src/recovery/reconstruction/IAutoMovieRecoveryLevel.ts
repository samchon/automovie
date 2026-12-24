import type { IAutoMovieContourLoft64 } from "../../geometry/loft/IAutoMovieContourLoft64";

/**
 * One height of a swept mesh where curves start, end, divide or join, or a flat
 * piece lies.
 *
 * Two neighbouring sections of the loft hold its curves, seen from below and
 * from above. Both lie in the one plane at `coordinateMm`, and all that is
 * between them are pieces of that plane.
 */
export interface IAutoMovieRecoveryLevel {
  /** The height, in millimetres. */
  coordinateMm: number;

  /** Coordinate of the section with the curves from below. */
  beforeMm: number;

  /**
   * Coordinate of the section with the curves above: the next number after
   * `beforeMm`, so that sections stay in increasing order.
   */
  afterMm: number;

  /**
   * What an open mesh adds to each group of the interval between the two
   * sections, in the order of the groups. Omitted where no open curve and no
   * border of the mesh lies in the plane.
   */
  pieces?: IAutoMovieRecoveryLevel.IPiece[];
}

/** Named shapes of `IAutoMovieRecoveryLevel`. */
export namespace IAutoMovieRecoveryLevel {
  /** The open curves and border lines of one group of curves at a height. */
  export interface IPiece {
    /** Open curves of the section below, by their place in its report. */
    before: number[];

    /** Open curves of the section above, by their place in its report. */
    after: number[];

    /**
     * Whether nothing happens to the group at this height: its one curve from
     * below goes on above.
     */
    continues: boolean;

    /**
     * The border of the mesh as far as it lies in the plane. Each line runs as
     * the one face it belongs to is wound, or against it where the winding is
     * negative. A line that a curve of the group follows has the same
     * coefficients.
     */
    borders: IAutoMovieContourLoft64.ISectionLoop[];
  }
}
