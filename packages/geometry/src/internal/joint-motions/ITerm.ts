import type { IAutoMovieJointMotion } from "@automovie/interface";

/** A contribution and its slot in the caller's weight vector. */
export interface ITerm {
  index: number;
  motion: IAutoMovieJointMotion;
}
