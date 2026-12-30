import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/**
 * A measured relation, as its publication states it.
 *
 * Such a relation holds between the numbers of its quantities in stated units, not
 * between the quantities, so its coefficients have no units of their own. The formula
 * therefore reads each input as a plain number and gives a plain number.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelLaw<Dimension extends string = string> {
  /** The study, its revision and the table or page of this relation. */
  readonly source: string;

  /** Every dimension that the formula reads. */
  readonly inputs: readonly IAutoMovieModelLaw.IInput<Dimension>[];

  /** The formula over the numbers of its inputs. */
  readonly value:
    | IAutoMovieModelDeclaration.IArithmetic<Dimension>
    | IAutoMovieModelDeclaration.IFunction<Dimension>
    | IAutoMovieModelDeclaration.IOrdered<Dimension>;

  /** Unit of the number that the formula gives. */
  readonly unit: AutoMovieModelUnit;
}

export namespace IAutoMovieModelLaw {
  /**
   * One dimension that the formula reads, with the range that the publication measured.
   *
   * Beyond the range the formula still gives a value, and a warning names the input.
   */
  export interface IInput<Dimension extends string> {
    readonly dimension: Dimension;

    /** Unit in which the dimension is declared and its number is read. */
    readonly unit: AutoMovieModelUnit;

    /** Least measured value. Absent where the publication gives none. */
    readonly minimum?: number;

    /** Greatest measured value. Absent where the publication gives none. */
    readonly maximum?: number;
  }
}
