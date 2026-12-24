import type { IAutoMovieSequenceDisplay } from "./IAutoMovieSequenceDisplay";
import type { IAutoMovieSequenceGap } from "./IAutoMovieSequenceGap";

/** A gap has a filler and no source time. */
export interface IAutoMovieSequenceDisplayGap
  extends
    IAutoMovieSequenceDisplay.ISpan,
    Pick<IAutoMovieSequenceGap, "type" | "filler" | "frames"> {
  readonly play: null;
}
