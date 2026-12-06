import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A superposed unit with its length, the square of it and its ratio reader.
 */
export interface IPreparedUnit {
  displacement: IAutoMovieVector3;
  duration: number;
  square: number;
  ratio: (t: number) => number;
}
