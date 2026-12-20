import type { IAutoMovieSequenceDisplay } from "./IAutoMovieSequenceDisplay";

/** A visible shot occurrence with independent central and active spans. */
export interface IAutoMovieSequenceDisplayPlay extends IAutoMovieSequenceDisplay.ISpan {
  readonly type: "play";
  readonly play: IAutoMovieSequenceDisplay.IPlay;
  readonly filler: null;
}
