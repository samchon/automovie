import type { IAutoMovieVector3 } from "@automovie/interface";

/** The world axes of periapsis, quadrature and angular momentum. */

export interface IOrbitalPerifocal {
  periapsis: IAutoMovieVector3;
  quadrature: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}
