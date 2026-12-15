import type { IAutoMovieFormCheck } from "./IAutoMovieFormCheck";
import type { IAutoMovieFormExpectation } from "./IAutoMovieFormExpectation";

/** An extent outside its range. */
export interface IAutoMovieFormCheckSizeFinding {
  /** The failed field. */
  field: "size";

  /** What was measured. */
  subject: IAutoMovieFormCheck.Subject;

  /** The axis whose extent failed. */
  axis: "x" | "y" | "z";

  /** The measured extent in metres. */
  measured: number;

  /** The expected range in metres. */
  expected: IAutoMovieFormExpectation.IRange;
}
