import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` argument of `choose`. */
export interface IChooseBody {
  measure: Pick<IAutoMovieBodyMeasure, "ankleHeight" | "shank">;
}
