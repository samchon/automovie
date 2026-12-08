import type {
  AutoMovieHumanDigit,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A digit's miss from its goal: the world offset to the goal and its length, metres. */
export interface IDigitMiss {
  digit: AutoMovieHumanDigit;
  delta: IAutoMovieVector3;
  distance: number;
}
