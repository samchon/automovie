import type {
  IAutoMovieFitDigitToTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IDigitContact extends IAutoMovieFitDigitToTarget.IResult {
  forward: IAutoMovieVector3;
}
