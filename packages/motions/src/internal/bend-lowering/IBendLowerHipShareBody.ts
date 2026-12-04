import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` argument of `hipShare`. */
export interface IBendLowerHipShareBody {
  measure: Pick<IAutoMovieBodyMeasure, "ankleHeight" | "shank" | "thigh">;
}
