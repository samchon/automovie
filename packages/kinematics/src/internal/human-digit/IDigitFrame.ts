import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A private effector reading, world metres and a world normal.
 */
export interface IDigitFrame {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  forward?: IAutoMovieVector3;
}
