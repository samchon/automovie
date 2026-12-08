import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** Counts by action id and the first entry in each playback role. */
export interface IHumanActionIndex {
  readonly occurrences: Map<string, number>;
  readonly segments: Map<number, IAutoMovieMotionHumanSegment>;
  readonly overlays: Map<number, IAutoMovieMotionHumanSegment>;
}
