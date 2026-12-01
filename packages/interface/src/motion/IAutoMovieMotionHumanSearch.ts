import type { IAutoMovieMotionHumanSearchNoFind } from "./IAutoMovieMotionHumanSearchNoFind";
import type { IAutoMovieMotionHumanSearchSearchBag } from "./IAutoMovieMotionHumanSearchSearchBag";

/** Inputs for a search of an open bag. */
export namespace IAutoMovieMotionHumanSearch {
  /** A search that finds its named item, or one with an authored miss. */
  export type IBagSearch =
    | IAutoMovieMotionHumanSearchSearchBag
    | IAutoMovieMotionHumanSearchNoFind;
}
