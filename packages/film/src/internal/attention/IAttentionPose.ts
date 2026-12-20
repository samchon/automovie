import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IAttentionPose {
  readonly point: IAutoMovieVector3;
  readonly chest: IAutoMovieVector3;
  readonly leftHand: IAutoMovieVector3;
  readonly rightHand: IAutoMovieVector3;
}
