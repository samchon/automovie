import type { IAutoMovieCompilerNode } from "../compiler";
import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieSoundPropagationProfile,
} from "../production";
import type { IAutoMovieSequenceEntry } from "./IAutoMovieSequenceEntry";
import type { IAutoMovieSequenceLayer } from "./IAutoMovieSequenceLayer";

/**
 * One picture track with any number of layers above it. OpenTimelineIO 363d71e8a986 track.cpp:221–271.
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
