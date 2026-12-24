import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelBand } from "./IAutoMovieModelBand";
import type { IAutoMovieModelChoice } from "./IAutoMovieModelChoice";
import type { IAutoMovieModelConstraint } from "./IAutoMovieModelConstraint";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelFigures } from "./IAutoMovieModelFigures";
import type { IAutoMovieModelLaw } from "./IAutoMovieModelLaw";
import type { IAutoMovieModelLimit } from "./IAutoMovieModelLimit";

/**
 * The dimensions and discrete choices that decide a variant.
 *
 * One draw admits the author's values, selects every choice, draws the rest and
 * reports all findings at once. Every dimension and axis has its own random
 * stream, so fixing one keeps the others, except those a constraint couples to
 * it.
 *
 * @template Dimension The family's dimensions.
 * @template Choices The option names of each axis, by axis; an axis that exists
 *   only under an option is optional.
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieModelDraw<
  Dimension extends string = string,
  Choices extends object = Record<string, string>,
> {
  /** The family's name, such as `barbell`, which findings carry. */
  family: string;

  /** Unit of every dimension the family has, in any variant. */
  units: Readonly<Record<Dimension, AutoMovieModelUnit>>;

  /**
   * An explicit seed takes precedence over an enclosing environment's stream.
   *
   * Equal draws with the same explicit seed share their resolved dimensions
   * across models. Without a seed, free choices require an explicit policy.
   */
  seed?: number;

  /**
   * Without an explicit or inherited seed, select the first eligible option
   * in UTF-16 code unit order. Resolve free dimensions in that order at the
   * midpoint of each constrained band, taking the upper middle for integers.
   * Omitted, the same values are taken without a seed, and a finding names each
   * choice and dimension that needs one.
   */
  unseeded?: "midpoint";

  /**
   * The author's values, each of which is the size. A family's whole parameter record
   * fits here; only the declared dimensions are read.
   */
  fixed?: Readonly<Partial<Record<Dimension, number | undefined>>>;

  /**
   * Bind dimensions to measures of what carries the model by its `attachment`, by
   * the names that the carrier gives them. A model has its own dimensions and its
   * `mass`, and a person the fields of `IAutoMovieBodyMeasure`.
   *
   * Only the named measures are read, in the carrier's units. A missing carrier, a
   * name that it does not have or another unit leaves the dimension without this
   * value, and of two providers the author's counts, each with a finding. Derived
   * dimensions can read these inputs by name.
   */
  wearer?: Readonly<Partial<Record<Dimension, string>>>;

  /**
   * Published ranges every variant shares, from which a seed draws.
   *
   * An author value outside one is taken with a warning. It is an error only on the
   * wrong side of zero for the range, or where a count is no whole number.
   */
  bands?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelFigures<Dimension>>>>;

  /**
   * What an author value has to meet. A limit is never drawn from, and beside a band,
   * figure or law of the same dimension it binds only what the author states.
   */
  limits?: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

  /** The discrete choices by axis, such as `kind` or `size`. */
  choices?: {
    readonly [Axis in keyof Choices]: IAutoMovieModelChoice<
      Dimension,
      NonNullable<Choices[Axis]> & string
    >;
  };

  /**
   * Dimensions that follow from the others once those are decided. A band or a
   * figure of the same dimension wins over its law, and an author value over them all.
   */
  laws?: Readonly<Partial<Record<
    Dimension,
    | IAutoMovieModelLaw<Dimension>
    | IAutoMovieModelDeclaration.IArithmetic<Dimension>
    | IAutoMovieModelDeclaration.IFunction<Dimension>
    | IAutoMovieModelDeclaration.IMeasure<Dimension>
  >>>;

  /**
   * Rows that couple selected dimensions.
   *
   * An inactive option removes its rows. Check rows involving derived
   * dimensions after resolution and tell a violation without redrawing.
   */
  constraints?: readonly IAutoMovieModelConstraint<Dimension>[];
}
