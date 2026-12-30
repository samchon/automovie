import type { IAutoMovieModelBand } from "./IAutoMovieModelBand";
import type { IAutoMovieModelChoice } from "./IAutoMovieModelChoice";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelFigures } from "./IAutoMovieModelFigures";
import type { IAutoMovieModelLaw } from "./IAutoMovieModelLaw";
import type { IAutoMovieModelLimit } from "./IAutoMovieModelLimit";
import type { IAutoMovieModelValue } from "./IAutoMovieModelValue";

/**
 * What one option of a choice fixes, opens and offers next.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelOption<Dimension extends string = string> {
  /**
   * Measurements the author supplies only for this option.
   *
   * Leave them out of other candidates. Where the draw or an option before this one
   * along the selected path fixes the same dimension otherwise, an error tells it and the
   * earlier value counts.
   */
  fixed?: Readonly<Partial<Record<Dimension, number | undefined>>>;

  /** Additional bounds and required measurements of this option alone. */
  limits?: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

  /**
   * Dimensions this catalogue entry fixes, in their declared units. A number
   * or closed expression gives the figure used to match and draw this option.
   * A figure wins over every band. An author value wins over the figure,
   * and a warning names one that differs.
   */
  figures?: Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IExpression<never>>>>;

  /**
   * Dimensions only this option has, or ranges that replace the shared ones. An
   * author value for a dimension that only another option has is passed over with a
   * finding.
   */
  bands?: Readonly<Partial<Record<
    Dimension,
    | IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
    | IAutoMovieModelValue
    | IAutoMovieModelFigures<Dimension>
  >>>;

  /**
   * Ranges this option allows within those that stand once every option is
   * selected, as a catalogue vehicle is made for horses of some sizes. Each
   * dimension keeps the overlap of both; a dimension an option fixes keeps its
   * figure.
   */
  narrows?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>>;

  /** Laws of this option's own, as a species' mass; they replace shared ones. */
  laws?: Readonly<Partial<Record<
    Dimension,
    | IAutoMovieModelLaw<Dimension>
    | IAutoMovieModelDeclaration.IArithmetic<Dimension>
    | IAutoMovieModelDeclaration.IFunction<Dimension>
    | IAutoMovieModelDeclaration.IOrdered<Dimension>
    | IAutoMovieModelDeclaration.IMeasure<Dimension>
  >>>;

  /** Choices that exist only under this option, by axis. */
  choices?: Readonly<Record<string, IAutoMovieModelChoice<Dimension>>>;
}
