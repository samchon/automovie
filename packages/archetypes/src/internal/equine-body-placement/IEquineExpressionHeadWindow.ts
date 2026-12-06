import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/** A head cue's window and its place in the time-ordered head cues. */
export interface IEquineExpressionHeadWindow
  extends AutoMovieEngineKeyframeSearch.IInterval {
  /** The cue's place in the time-ordered head cues. */
  index: number;
}
