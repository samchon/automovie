import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

export interface ISingleGate {
  readonly rotation: IAutoMovieQuaternion;
  readonly inverse: IAutoMovieQuaternion;
  readonly axis: IAutoMovieVector3;
  readonly upper: number;
  readonly lower: number;
  readonly centre: number;
}
