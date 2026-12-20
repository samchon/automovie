import type { IAutoMovieSampledChannel } from "@automovie/interface";

/** The prepared sampling of a clip sequence, its channels by place. */
export interface ISampleClipSequence {
  /** The channel keys of every track, in order of first appearance. */
  keys: readonly string[];

  /**
   * Each channel's winning record at a shot time.
   *
   * `undefined` marks a channel before its first track.
   */
  sample: (t: number) => (IAutoMovieSampledChannel | undefined)[];
}
