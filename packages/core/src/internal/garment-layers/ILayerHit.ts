import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ILayerHit {
  readonly normal: IAutoMovieVector3;
  readonly gap: number;
  readonly ids: readonly number[];
  readonly weights: readonly number[];
}
