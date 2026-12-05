import type { IAutoMovieVector3 } from "@automovie/interface";

/** A fingertip stroke between two keyboard points. */
export interface IKeyboardStroke {
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}
