import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/** The `body` argument of `chest`. */
export interface IChestBody {
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "chestHeight" | "hipHeight" | "chestDepth"
  >;
}
