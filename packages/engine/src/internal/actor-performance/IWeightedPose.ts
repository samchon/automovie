import { IAutoMoviePose } from "@automovie/interface";

/** A sampled pose and its layer weight. */
export interface IWeightedPose {
  pose: IAutoMoviePose;
  weight: number;
}
