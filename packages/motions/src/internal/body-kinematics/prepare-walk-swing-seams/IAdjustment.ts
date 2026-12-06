import type {
  IAutoMovieVector3,
  IAutoMovieQuaternion,
} from "@automovie/interface";

export interface IAdjustment {
  ankle: IAutoMovieVector3;
  knee: IAutoMovieVector3;
  turn: (u: number) => IAutoMovieQuaternion;
  toes: number;
}
