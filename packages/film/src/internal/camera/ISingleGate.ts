import type { IAutoMovieQuaternion } from "@automovie/interface";

export interface ISingleGate {
  readonly rotation: IAutoMovieQuaternion;
  readonly inverse: IAutoMovieQuaternion;
  readonly upper: number;
  readonly lower: number;
  readonly centre: number;
}
