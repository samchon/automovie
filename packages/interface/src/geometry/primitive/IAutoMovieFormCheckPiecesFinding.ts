import type { IAutoMovieFormCheck } from "./IAutoMovieFormCheck";

/** A piece count that differs from the expected one. */
export interface IAutoMovieFormCheckPiecesFinding {
  /** The failed field. */
  field: "pieces";

  /** What was measured. */
  subject: IAutoMovieFormCheck.Subject;

  /** The measured number of pieces. */
  measured: number;

  /** The expected number of pieces. */
  expected: number;
}
