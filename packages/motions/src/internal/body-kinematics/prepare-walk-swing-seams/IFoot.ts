import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IFoot {
  ankle: IAutoMovieVector3;
  knee: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  toes: number;
}
