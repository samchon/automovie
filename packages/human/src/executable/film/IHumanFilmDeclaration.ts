import type { IAutoMovieMotionPerformance, IAutoMovieSequence } from "@automovie/interface";

/** One staged performance and the edit that shows it. */
export interface IHumanFilmDeclaration {
  readonly performance: IAutoMovieMotionPerformance;
  readonly sequence: IAutoMovieSequence;
}
