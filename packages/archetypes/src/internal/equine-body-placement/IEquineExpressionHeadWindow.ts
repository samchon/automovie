import type { AutoMovieCoreKeyframeSearch } from "@automovie/core";

/** A head cue's window and its place in the time-ordered head cues. */
export interface IEquineExpressionHeadWindow
  extends AutoMovieCoreKeyframeSearch.IInterval {
  /** The cue's place in the time-ordered head cues. */
  index: number;
}
