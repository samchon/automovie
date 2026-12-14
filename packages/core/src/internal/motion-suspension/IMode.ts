import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One mode's angular frequency, damping and chassis drive conversion.
 */
export interface IMode {
  omega: number;
  squared: number;
  damping: number;
  drive: (acceleration: IAutoMovieVector3) => number;
}
