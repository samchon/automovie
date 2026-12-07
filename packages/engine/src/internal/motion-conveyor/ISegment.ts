import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Fixed interpolation and orientation of one nonempty segment. */
export interface ISegment {
  start: number;
  span: number;
  origin: IAutoMovieVector3;
  step: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
