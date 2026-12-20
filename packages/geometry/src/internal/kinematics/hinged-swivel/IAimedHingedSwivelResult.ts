import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IAimedHingedSwivelResult {
  lower: IAutoMovieQuaternion;
  line: IAutoMovieVector3;
  aim: IAutoMovieQuaternion;
}
