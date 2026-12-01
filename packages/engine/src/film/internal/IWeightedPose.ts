import { IAutoMoviePose } from "@automovie/interface";

/** A sampled pose and its layer weight. */
export interface ILayerClipsSample {
  pose: IAutoMoviePose;
  weight: number;
}
