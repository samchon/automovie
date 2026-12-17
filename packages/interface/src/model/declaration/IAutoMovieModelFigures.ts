import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";

/**
 * What the read models of a kind give for one dimension, from which the compiler
 * takes the band that a model without that figure borrows: from the least read
 * figure to the greatest.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelFigures<Dimension extends string = string> {
  /** The read models by name; one that does not give the dimension is skipped. */
  rows: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>> | undefined>
  >;

  /** The dimension whose figures are taken. */
  dimension: Dimension;

  /** Unit of its figures. */
  unit: AutoMovieModelUnit;

  /** Where the figures were read, and what borrows them. */
  source: string;

  /**
   * A lower end read elsewhere, in place of the least figure, which it may not
   * exceed.
   */
  least?: number;

  /**
   * An upper end read elsewhere, in place of the greatest figure, which it may not
   * fall below.
   */
  most?: number;

  /** True when a figure is estimated or relies on a secondary source. */
  provisional?: true;
}
