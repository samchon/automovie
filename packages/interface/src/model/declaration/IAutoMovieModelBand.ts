import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * Inclusive finite range of one dimension, with its unit and source.
 *
 * State one only where a source gives a range or several measured objects span it.
 * A single published size is an `IAutoMovieModelValue`.
 *
 * @template Endpoint A draw accepts constant expressions without dimension
 *   reads. The resolved range records numbers in the band's unit.
 */
export interface IAutoMovieModelBand<Endpoint extends IAutoMovieModelDeclaration.IExpression<never> = number> {
  /** Inclusive lower endpoint in `unit`. */
  minimum: Endpoint;

  /** Inclusive upper endpoint in `unit`. */
  maximum: Endpoint;

  /** Measurement unit of both endpoints. */
  unit: AutoMovieModelUnit;

  /**
   * True for a count: only whole numbers are drawn, each as likely as another,
   * and any other fixed value is rounded, with a finding.
   */
  whole?: true;

  /** Where the range was read, or why it is a fair estimate. */
  source: IAutoMovieModelSource;
}
