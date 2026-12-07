import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The `body` of `IHalfMember`. */
export interface IHalfMemberBody {
  measure: Pick<
    IAutoMovieBodyMeasure,
    "shoulderHalfWidth" | "upperArmRadius"
  >;
}
