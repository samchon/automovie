import type { IAutoMovieCompilerNode } from "../compiler";
import type {
  IAutoMovieAssetLedger,
  IAutoMovieProductionFrameRate,
  IAutoMovieSoundPropagationProfile,
} from "../production";
import type { IAutoMovieSequenceEntry } from "./IAutoMovieSequenceEntry";
import type { IAutoMovieSequenceLayer } from "./IAutoMovieSequenceLayer";

/**
 * One picture track with any number of layers above it.
 *
 * Only shot spans and filled gaps advance the production clock.
 */
export interface IAutoMovieSequence extends IAutoMovieCompilerNode {
  readonly type: "sequence";
  /** Display label, null for an unnamed sequence. */
  readonly name: string | null;
  /** Output frame grid, with its origin at production second zero. */
  readonly rate: IAutoMovieProductionFrameRate;
  /** Apply the declared acoustic propagation law at each sound occurrence. */
  readonly propagationProfile?: IAutoMovieSoundPropagationProfile;

  /**
   * The production of this film and its asset records, which admit the font
   * files of its shots and state the bytes of the fonts and images that its
   * surface graphics read. A file without a record, or with other bytes than
   * its record states, is not read: its text takes the font of the system and
   * its image is left out. Omitted, the records are unknown, and a font file
   * is a warning. With no record in the list, every font file is an error.
   */
  readonly ledger?: IAutoMovieAssetLedger;

  /**
   * Occurrences in playback order. A sequence can consist entirely of gaps.
   *
   * @minItems 1
   */
  readonly entries: readonly IAutoMovieSequenceEntry[];

  /**
   * Pictures laid over the entries, from the bottom to the top. Each clip
   * covers the mix of everything under it by its own weight. They do not
   * change the length of the film. Omitted, the entries alone are the picture.
   */
  readonly layers?: readonly IAutoMovieSequenceLayer[];
}
