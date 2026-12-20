import type { IAutoMovieVector3 as Vector } from "@automovie/interface";


/** Each present sum records at least one contribution, even if it cancels. */
export interface IFlockInfluence {
  away: Vector | undefined;
  aligned: Vector | undefined;
  toward: Vector | undefined;
}
