import type { IAutoMovieModelBand } from "./IAutoMovieModelBand";
import type { IAutoMovieModelChoice } from "./IAutoMovieModelChoice";
import type { IAutoMovieModelLaw } from "./IAutoMovieModelLaw";
import type { IAutoMovieModelUnmeasured } from "./IAutoMovieModelUnmeasured";

/**
 * What one option of a choice fixes, opens and offers next.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelOption<Dimension extends string = string> {
  /**
   * Dimensions this catalogue entry fixes, in their declared units. They win
   * over every band, and an author value for one of them is refused.
   */
  figures?: Readonly<Partial<Record<Dimension, number>>>;

  /**
   * Dimensions only this option has, or ranges that replace the shared ones. An
   * author value for a dimension that only another option has is refused.
   */
  bands?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;

  /**
   * Ranges this option allows within those that stand once every option is
   * selected, as a catalogue vehicle is made for horses of some sizes. Each
   * dimension keeps the overlap of both; a dimension an option fixes keeps its
   * figure.
   */
  narrows?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;

  /** Laws of this option's own, as a species' mass; they replace shared ones. */
  laws?: Readonly<Partial<Record<Dimension, IAutoMovieModelLaw<Dimension>>>>;

  /**
   * Dimensions this option has and no source gives, as a breed whose bones were
   * never measured. They replace a shared range or law of the same dimension,
   * which belongs to another kind.
   */
  unmeasured?: Readonly<Partial<Record<Dimension, IAutoMovieModelUnmeasured>>>;

  /** Choices that exist only under this option, by axis. */
  choices?: Readonly<Record<string, IAutoMovieModelChoice<Dimension>>>;
}
