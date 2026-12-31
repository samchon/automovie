import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * One figure of a garment with the range its family admits. A figure outside it is cut as
 * it is stated, and a finding names it.
 */
export interface IAutoMovieGarmentLimit {
  /** The parameter that a finding names. */
  readonly path: string;

  /** Check the figure only under this condition. */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;

  /**
   * The figure, one read after the unknowns are solved, or the finished width
   * of a piece. It measures no points.
   */
  readonly value:
    | IAutoMovieGarmentDeclaration.Coordinate
    | IAutoMovieGarmentDeclaration.IWidth;

  /** The figure must be greater than this. */
  readonly above?: IAutoMovieGarmentDeclaration.Amount;

  /** The figure must be smaller than this. */
  readonly below?: IAutoMovieGarmentDeclaration.Amount;

  /** The figure must not be smaller than this. */
  readonly minimum?: IAutoMovieGarmentDeclaration.Amount;

  /** The figure must not be greater than this. */
  readonly maximum?: IAutoMovieGarmentDeclaration.Amount;

  /** Require a whole number in addition to the bounds. Omit to allow fractions. */
  readonly whole?: true;

  /**
   * How a figure outside the range is told. `warning` suits one that the garment can still be
   * sewn and worn with. Absent: as an error.
   */
  readonly severity?: "warning";

  /** Why the garment needs the range. */
  readonly reason: string;
}
