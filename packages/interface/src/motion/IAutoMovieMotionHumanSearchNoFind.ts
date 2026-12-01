import type { IAutoMovieMotionHumanSearchSearchBag } from "./IAutoMovieMotionHumanSearchSearchBag";

/** Search the bag without taking an item. */
export interface IAutoMovieMotionHumanSearchNoFind extends Pick<
  IAutoMovieMotionHumanSearchSearchBag,
  "bag" | "hand"
> {
  /** The author selects a completed search with no pickup. */
  type: "no-find";
}
