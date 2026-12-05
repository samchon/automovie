import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` of `IInput`. */
export interface IKneelPlacementBody {
  measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank">;
}
