import type { IAutoMovieFormCheckGeneraFinding } from "./IAutoMovieFormCheckGeneraFinding";
import type { IAutoMovieFormCheckPairFinding } from "./IAutoMovieFormCheckPairFinding";
import type { IAutoMovieFormCheckPiecesFinding } from "./IAutoMovieFormCheckPiecesFinding";
import type { IAutoMovieFormCheckPointFinding } from "./IAutoMovieFormCheckPointFinding";
import type { IAutoMovieFormCheckSizeFinding } from "./IAutoMovieFormCheckSizeFinding";
import type { IAutoMovieFormExpectation } from "./IAutoMovieFormExpectation";

/**
 * The result of checking a form against an `IAutoMovieFormExpectation`, as
 * `checkFormExpectation` returns it.
 *
 * A form passes when `findings` holds no entry whose subject is `form` and
 * `loose` is empty. Findings on a mutant are expected: they are what shows the
 * expectation can fail.
 */
export interface IAutoMovieFormCheck {
  /**
   * One entry per failed field, point or pair, for the form and for each
   * mutant, in the order form, box, hull and, within each, in field order.
   */
  findings: IAutoMovieFormCheck.IFinding[];

  /**
   * Each mutant that passes every given shape field and is not listed in the
   * expectation's `matches`, so the expectation cannot tell it from the form.
   */
  loose: IAutoMovieFormExpectation.Mutant[];
}

/** Members of the form check. */
export namespace IAutoMovieFormCheck {
  /** What was measured: the form itself, its box or its hull. */
  export type Subject = "form" | IAutoMovieFormExpectation.Mutant;

  /** One failed expectation, discriminated by the field it failed. */
  export type IFinding =
    | IAutoMovieFormCheckSizeFinding
    | IAutoMovieFormCheckPiecesFinding
    | IAutoMovieFormCheckGeneraFinding
    | IAutoMovieFormCheckPointFinding
    | IAutoMovieFormCheckPairFinding;
}
