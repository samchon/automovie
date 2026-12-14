import type {
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IFormationFrame {
  point: (point: IAutoMovieVector3) => IAutoMovieVector3;
  offset: (offset: IAutoMovieVector3) => IAutoMovieVector3;
}
