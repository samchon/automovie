import type { IAutoMovieSequenceDisplay } from "./IAutoMovieSequenceDisplay";
import type { IAutoMovieSequenceGap } from "./IAutoMovieSequenceGap";

/** A gap has a filler and no source time. */
export interface IAutoMovieSequenceDisplayGap extends IAutoMovieSequenceDisplay.ISpan {
  readonly type: "gap";
  readonly play: null;
  readonly filler: IAutoMovieSequenceGap["filler"];
  /**
   * Gap duration in output frames.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly frames: number;
}
