import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/** The `body` argument of `head`. */
export interface IHeadBody {
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "headHeight" | "headRadius" | "hipHeight"
  >;
}
