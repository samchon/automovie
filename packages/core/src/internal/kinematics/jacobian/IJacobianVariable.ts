import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IJacobianVariable {
  /** World unit axis oriented toward increasing coordinate values. */
  axis: IAutoMovieVector3;

  /** World joint origin in metres. */
  origin: IAutoMovieVector3;
}
