import type { IAutoMovieMotionPerformance, IAutoMovieSequence } from "@automovie/interface";

/** One staged performance and the edit that shows it. The edit names the performance, so a session needs both. */
export interface IHumanFilmDeclaration {
  readonly performance: IAutoMovieMotionPerformance;
  readonly sequence: IAutoMovieSequence;
}
