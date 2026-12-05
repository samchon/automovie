import type { AutoMovieHumanDigit, IAutoMovieVector3 } from "@automovie/interface";

export interface IDigitMiss {
  digit: AutoMovieHumanDigit;
  delta: IAutoMovieVector3;
  distance: number;
}
