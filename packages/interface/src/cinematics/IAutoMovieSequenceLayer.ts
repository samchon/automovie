import type { IAutoMovieSequenceClip } from "./IAutoMovieSequenceClip";

/** Clips on one level above the entries of a sequence. */
export interface IAutoMovieSequenceLayer {
  readonly id: string;
  /**
   * Clips in playback order that do not overlap. A crossing of two clips
   * needs two layers.
   */
  readonly clips: readonly IAutoMovieSequenceClip[];
}
