import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/** One evaluated member of a posture family and its signed distance. */
export interface IHumanBalancePoiseSample extends IAutoMovieMotionHumanBalance.IPoised {
  distance: number;
}
