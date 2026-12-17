import type { IAutoMovieModelBand } from "./IAutoMovieModelBand";
import type { IAutoMovieModelChoice } from "./IAutoMovieModelChoice";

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
   * Ranges this option allows within those already open, as a catalogue vehicle is
   * made for horses of some sizes. Each dimension keeps the overlap of both.
   */
  narrows?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;

  /** Choices that exist only under this option, by axis. */
  choices?: Readonly<Record<string, IAutoMovieModelChoice<Dimension>>>;
}
