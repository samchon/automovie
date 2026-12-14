import type { IAutoMovieDeliveryCropNdc } from "@automovie/interface";

export interface IPlaneValueFrustum {
  near: number;
  far: number;
  halfX: number;
  halfY: number;
  crop: IAutoMovieDeliveryCropNdc;
}
