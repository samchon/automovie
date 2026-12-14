import type { IAutoMovieVector3 } from "@automovie/interface";

/** Scaling from physical derivatives to the segment's unit polynomial. */
export interface ISpan {
  inverse: number;
  weight: number;
  scales: readonly number[];
  displacement: IAutoMovieVector3;
}
