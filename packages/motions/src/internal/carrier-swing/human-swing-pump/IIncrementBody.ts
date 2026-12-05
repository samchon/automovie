import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * Only the lengths and body mass used by the swing's moment balance.
 */
export interface IIncrementBody {
  profile: Pick<IAutoMovieMotionHumanBody["profile"], "mass">;
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "shoulderHeight" | "hipHeight" | "thigh" | "shank"
  >;
}
