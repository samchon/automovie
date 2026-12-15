import type { IAutoMovieFormCheck } from "./IAutoMovieFormCheck";

/** Piece genera that differ from the expected ones. */
export interface IAutoMovieFormCheckGeneraFinding {
  /** The failed field. */
  field: "genera";

  /** What was measured. */
  subject: IAutoMovieFormCheck.Subject;

  /**
   * Each piece's genus in ascending order, nulls last, a null standing for a
   * piece that is not a manifold orientable surface.
   */
  measured: (number | null)[];

  /** The expected genera in ascending order. */
  expected: number[];
}
