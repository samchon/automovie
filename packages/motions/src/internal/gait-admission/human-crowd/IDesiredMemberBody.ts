import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` of `IDesiredMember`. */
export interface IDesiredMemberBody {
  measure: Pick<IAutoMovieBodyMeasure, "hipHeight">;
}
