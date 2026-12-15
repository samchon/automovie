import type { IAutoMovieFormExpectation } from "./IAutoMovieFormExpectation";
import type { IAutoMovieModelContact } from "./IAutoMovieModelContact";

/** A part pair that does not meet as expected; only the form has pairs. */
export interface IAutoMovieFormCheckPairFinding {
  /** The failed field. */
  field: "pairs";

  /** What was measured; always the form. */
  subject: "form";

  /** The expected pair. */
  expected: IAutoMovieFormExpectation.IPair;

  /** The contact report's record for the pair. */
  measured: IAutoMovieModelContact;
}
