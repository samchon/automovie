import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** One figure of a garment with the range its family admits. */
export interface IAutoMovieGarmentLimit {
  /** The parameter a refusal names. */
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
  readonly above?: number;

  /** The figure must be smaller than this. */
  readonly below?: number;

  /** The figure must not be smaller than this. */
  readonly minimum?: number;

  /** The figure must not be greater than this. */
  readonly maximum?: number;

  /** Why the garment needs the range. */
  readonly reason: string;
}
