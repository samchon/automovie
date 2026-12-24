import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelBand } from "./IAutoMovieModelBand";

/**
 * A variant's decided dimensions and choices, and where each came from.
 *
 * @template Dimension The family's dimensions.
 * @template Choices The option names of each axis, by axis.
 */
export interface IAutoMovieModelDimensions<
  Dimension extends string = string,
  Choices extends object = Record<string, string>,
> {
  /** The family's name, which findings carry. */
  readonly family: string;

  /** Value of each dimension this variant has, in its unit. */
  readonly values: Readonly<Partial<Record<Dimension, number>>>;

  /** The selected option of each axis. */
  readonly choices: Readonly<Choices>;

  /** The range of each dimension that was fixed by the author or drawn. */
  readonly bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;

  /** The axis whose option fixed a dimension. */
  readonly figures: Readonly<Partial<Record<Dimension, string>>>;

  /** The declared unit of every dimension the family has. */
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
