import type { IAutoMovieSampledChannel } from "@automovie/interface";

/** The prepared sampling of one clip, its channels by place. */
export interface ISampleClip {
  /** The channel key of each track, in track order. */
  keys: readonly string[];

  /** Each track's sampled channel at a clip-local time, in track order. */
  sample: (t: number) => IAutoMovieSampledChannel[];
}
